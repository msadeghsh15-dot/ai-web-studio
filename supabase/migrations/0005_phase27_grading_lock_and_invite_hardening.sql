-- ============================================================
-- Migration 0005: Phase 2.7 — Anti-Race Attempt Lock, Explanation Gating & Professor Invite Hardening
-- Closes Muse Round 6 (explanation leak + attempt race) & Manus/Cue findings (max_attempts, bound_phone, course cap).
-- ============================================================

-- 1) Harden grade_student_answer:
--    - Transaction-scoped advisory lock per (user_id, question_id) prevents concurrent race past 5 attempts
--    - Explanation is returned ONLY when is_correct = true, needs_self_review = true, OR attempts_used >= max_attempts
CREATE OR REPLACE FUNCTION public.grade_student_answer(
  p_question_id uuid,
  p_submitted jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_prompt record;
  v_key record;
  v_recent_attempts int := 0;
  v_attempts_after int := 0;
  v_max_attempts constant int := 5;
  v_is_correct boolean := false;
  v_needs_self_review boolean := false;
  v_reveal_explanation boolean := false;
  v_submitted_text text;
  v_expected_text text;
  v_sub_bool_raw text;
  v_exp_bool_raw text;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  IF p_submitted IS NULL OR jsonb_typeof(p_submitted) <> 'object' THEN
    RAISE EXCEPTION 'INVALID_PAYLOAD';
  END IF;

  SELECT id, course_id, q_type, status
  INTO v_prompt
  FROM public.question_prompts
  WHERE id = p_question_id;

  IF NOT FOUND OR v_prompt.status <> 'published' THEN
    RAISE EXCEPTION 'QUESTION_NOT_AVAILABLE';
  END IF;

  IF NOT (
    public.has_active_enrollment(v_prompt.course_id)
    OR public.is_admin()
    OR public.is_professor_of(v_prompt.course_id)
  ) THEN
    RAISE EXCEPTION 'SUBSCRIPTION_REQUIRED';
  END IF;

  -- Serialize concurrent grading calls for the same (user, question) to eliminate attempt-limit race
  PERFORM pg_advisory_xact_lock(
    hashtext('qpa:' || v_user_id::text || ':' || p_question_id::text)
  );

  SELECT COUNT(*)::int
  INTO v_recent_attempts
  FROM public.question_practice_attempts
  WHERE user_id = v_user_id
    AND question_id = p_question_id
    AND attempted_at >= now() - interval '1 hour';

  IF v_recent_attempts >= v_max_attempts THEN
    RAISE EXCEPTION 'ATTEMPT_LIMIT_EXCEEDED';
  END IF;

  SELECT correct_payload, explanation
  INTO v_key
  FROM public.question_keys
  WHERE question_id = p_question_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ANSWER_KEY_MISSING';
  END IF;

  IF v_prompt.q_type = 'mcq' THEN
    v_submitted_text := trim(COALESCE(p_submitted->>'option_id', ''));
    v_expected_text := trim(COALESCE(v_key.correct_payload->>'correct_option_id', v_key.correct_payload->>'answer', ''));
    v_is_correct := (v_submitted_text <> '' AND v_submitted_text = v_expected_text);

  ELSIF v_prompt.q_type = 'true_false' THEN
    v_sub_bool_raw := lower(trim(COALESCE(p_submitted->>'answer', '')));
    v_exp_bool_raw := lower(trim(COALESCE(v_key.correct_payload->>'answer', '')));
    IF v_sub_bool_raw NOT IN ('true', 'false') THEN
      RAISE EXCEPTION 'INVALID_BOOLEAN_ANSWER';
    END IF;
    v_is_correct := (v_sub_bool_raw = v_exp_bool_raw);

  ELSIF v_prompt.q_type = 'fill_blank' THEN
    v_submitted_text := lower(trim(COALESCE(p_submitted->>'text', '')));
    v_expected_text := lower(trim(COALESCE(v_key.correct_payload->>'answer', '')));
    v_is_correct := (v_submitted_text <> '' AND v_submitted_text = v_expected_text);

    IF NOT v_is_correct AND v_submitted_text <> '' AND jsonb_typeof(v_key.correct_payload->'accepted_answers') = 'array' THEN
      SELECT EXISTS (
        SELECT 1
        FROM jsonb_array_elements(v_key.correct_payload->'accepted_answers') AS elem
        WHERE (
          jsonb_typeof(elem) = 'string'
          AND lower(trim(trim(both '"' from elem::text))) = v_submitted_text
        ) OR (
          jsonb_typeof(elem) = 'array'
          AND EXISTS (
            SELECT 1
            FROM jsonb_array_elements_text(elem) AS sub_ans
            WHERE lower(trim(sub_ans)) = v_submitted_text
          )
        )
      ) INTO v_is_correct;
    END IF;

  ELSIF v_prompt.q_type = 'descriptive' THEN
    v_submitted_text := trim(COALESCE(p_submitted->>'text', ''));
    IF length(v_submitted_text) < 2 THEN
      RAISE EXCEPTION 'EMPTY_DESCRIPTIVE_ANSWER';
    END IF;
    v_needs_self_review := true;
    v_is_correct := false;
  ELSE
    RAISE EXCEPTION 'UNSUPPORTED_QUESTION_TYPE';
  END IF;

  INSERT INTO public.question_practice_attempts (user_id, course_id, question_id, is_correct)
  VALUES (v_user_id, v_prompt.course_id, p_question_id, v_is_correct);

  v_attempts_after := v_recent_attempts + 1;
  -- Only reveal explanation on correct answer, descriptive self-review, or final attempt (Muse Round 6 fix)
  v_reveal_explanation := v_is_correct OR v_needs_self_review OR (v_attempts_after >= v_max_attempts);

  RETURN jsonb_build_object(
    'question_id', p_question_id,
    'is_correct', v_is_correct,
    'needs_self_review', v_needs_self_review,
    'explanation', CASE WHEN v_reveal_explanation THEN COALESCE(v_key.explanation, '') ELSE '' END,
    'explanation_locked', NOT v_reveal_explanation,
    'attempts_used', v_attempts_after,
    'remaining_attempts', GREATEST(0, v_max_attempts - v_attempts_after)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.grade_student_answer(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.grade_student_answer(uuid, jsonb) TO authenticated;

-- 2) Harden redeem_professor_invite (Manus/Cue findings):
--    - Enforce max_attempts
--    - Enforce bound_phone when set
--    - Cap p_course_ids to 1..20 items
CREATE OR REPLACE FUNCTION public.redeem_professor_invite(
  p_raw_code text,
  p_course_ids uuid[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_hash text := encode(digest(trim(COALESCE(p_raw_code, '')), 'sha256'), 'hex');
  v_invite record;
  v_email text;
  v_phone text;
  v_cid uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_course_ids IS NULL OR COALESCE(array_length(p_course_ids, 1), 0) < 1 OR array_length(p_course_ids, 1) > 20 THEN
    RAISE EXCEPTION 'تعداد دروس انتخابی باید بین ۱ تا ۲۰ درس باشد';
  END IF;

  SELECT email INTO v_email FROM auth.users WHERE id = v_uid;
  SELECT phone INTO v_phone FROM public.profiles WHERE id = v_uid;

  SELECT * INTO v_invite
  FROM public.professor_invite_codes
  WHERE code_hash = v_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'کد تأیید نامعتبر است';
  END IF;

  IF v_invite.revoked_at IS NOT NULL OR v_invite.used_at IS NOT NULL THEN
    RAISE EXCEPTION 'این کد قبلاً استفاده یا لغو شده است';
  END IF;

  IF v_invite.attempts_used >= v_invite.max_attempts THEN
    RAISE EXCEPTION 'سقف تلاش مجاز برای این کد به پایان رسیده است';
  END IF;

  IF now() >= v_invite.expires_at THEN
    RAISE EXCEPTION 'مهلت استفاده از این کد به پایان رسیده است';
  END IF;

  IF v_invite.bound_email IS NOT NULL AND lower(trim(v_invite.bound_email)) <> lower(trim(COALESCE(v_email, ''))) THEN
    UPDATE public.professor_invite_codes SET attempts_used = attempts_used + 1 WHERE id = v_invite.id;
    RAISE EXCEPTION 'این کد متعلق به ایمیل شما نیست';
  END IF;

  IF v_invite.bound_phone IS NOT NULL AND trim(v_invite.bound_phone) <> trim(COALESCE(v_phone, '')) THEN
    UPDATE public.professor_invite_codes SET attempts_used = attempts_used + 1 WHERE id = v_invite.id;
    RAISE EXCEPTION 'این کد متعلق به شماره موبایل شما نیست';
  END IF;

  UPDATE public.professor_invite_codes
  SET used_by = v_uid, used_at = now()
  WHERE id = v_invite.id;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_uid, 'professor')
  ON CONFLICT (user_id) DO UPDATE SET role = 'professor', updated_at = now();

  FOREACH v_cid IN ARRAY p_course_ids LOOP
    INSERT INTO public.professor_courses (professor_id, course_id, approval_status)
    VALUES (v_uid, v_cid, 'pending')
    ON CONFLICT (professor_id, course_id) DO NOTHING;
  END LOOP;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_uid,
    'redeem_professor_invite',
    'professor_invite_codes',
    v_invite.id,
    jsonb_build_object('requested_courses', p_course_ids)
  );

  RETURN jsonb_build_object('ok', true, 'role', 'professor', 'approval', 'pending_admin_review');
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_professor_invite(text, uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_professor_invite(text, uuid[]) TO authenticated;
