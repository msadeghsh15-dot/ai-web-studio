-- ============================================================
-- Migration 0009: Phase 2.11 — Canonical professor_courses Fix
-- & Empty-Answer Guard in grade_student_answer
-- Closes Muse Round 15 & Manus/Cue Phase 2.x Blockers
-- ============================================================

-- 1) Fix redeem_professor_invite to write to canonical public.professor_courses (approval_status='pending')
CREATE OR REPLACE FUNCTION public.redeem_professor_invite(
  p_raw_code text,
  p_course_ids uuid[] DEFAULT ARRAY[]::uuid[]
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
  v_courses_len int := COALESCE(array_length(p_course_ids, 1), 0);
  v_new_attempts int;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  IF v_courses_len > 20 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'TOO_MANY_COURSES',
      'message', 'حداکثر ۲۰ درس هم‌زمان قابل انتخاب است.'
    );
  END IF;

  SELECT email INTO v_email FROM auth.users WHERE id = v_uid;
  SELECT phone INTO v_phone FROM public.profiles WHERE id = v_uid;

  SELECT * INTO v_invite
  FROM public.professor_invite_codes
  WHERE code_hash = v_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVITE_INVALID',
      'message', 'کد تأیید نامعتبر است.'
    );
  END IF;

  IF v_invite.revoked_at IS NOT NULL OR v_invite.used_at IS NOT NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVITE_USED_OR_REVOKED',
      'message', 'این کد قبلاً استفاده یا لغو شده است.'
    );
  END IF;

  IF v_invite.attempts_used >= v_invite.max_attempts THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVITE_MAX_ATTEMPTS',
      'message', 'سقف تلاش مجاز برای این کد به پایان رسیده است.',
      'attempts_left', 0
    );
  END IF;

  IF now() >= v_invite.expires_at THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVITE_EXPIRED',
      'message', 'مهلت استفاده از این کد به پایان رسیده است.'
    );
  END IF;

  IF (v_invite.bound_email IS NOT NULL AND lower(trim(v_invite.bound_email)) <> lower(trim(COALESCE(v_email, ''))))
     OR (v_invite.bound_phone IS NOT NULL AND trim(v_invite.bound_phone) <> trim(COALESCE(v_phone, ''))) THEN
    v_new_attempts := v_invite.attempts_used + 1;
    UPDATE public.professor_invite_codes
    SET attempts_used = v_new_attempts
    WHERE id = v_invite.id;

    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVITE_IDENTITY_MISMATCH',
      'message', 'این کد دعوت به ایمیل یا شماره موبایل دیگری اختصاص دارد.',
      'attempts_left', GREATEST(v_invite.max_attempts - v_new_attempts, 0)
    );
  END IF;

  UPDATE public.professor_invite_codes
  SET used_at = now(),
      used_by = v_uid,
      attempts_used = attempts_used + 1
  WHERE id = v_invite.id;

  INSERT INTO public.user_roles (user_id, role, updated_at)
  VALUES (v_uid, 'professor', now())
  ON CONFLICT (user_id) DO UPDATE SET role = 'professor', updated_at = now();

  IF v_courses_len > 0 THEN
    FOREACH v_cid IN ARRAY p_course_ids
    LOOP
      IF EXISTS (SELECT 1 FROM public.courses WHERE id = v_cid) THEN
        INSERT INTO public.professor_courses (professor_id, course_id, approval_status)
        VALUES (v_uid, v_cid, 'pending')
        ON CONFLICT (professor_id, course_id) DO NOTHING;
      END IF;
    END LOOP;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'code', 'REDEEMED',
    'message', 'حساب استادی با موفقیت تأیید شد.'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_professor_invite(text, uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_professor_invite(text, uuid[]) TO authenticated;

-- 2) Harden grade_student_answer: reject empty answers on mcq / fill_blank / descriptive
--    BEFORE recording an attempt or revealing explanation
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
  v_q record;
  v_key record;
  v_recent_attempts int := 0;
  v_is_correct boolean := false;
  v_needs_self_review boolean := false;
  v_submitted_opt text;
  v_submitted_text text;
  v_correct_text text;
  v_sub_x numeric;
  v_sub_y numeric;
  v_zone jsonb;
  v_dx numeric;
  v_dy numeric;
  v_r numeric;
  v_attempts_after int;
  v_show_explanation boolean := false;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  IF p_submitted IS NULL OR jsonb_typeof(p_submitted) <> 'object' THEN
    RAISE EXCEPTION 'EMPTY_ANSWER';
  END IF;

  SELECT id, course_id, q_type, status
  INTO v_q
  FROM public.question_prompts
  WHERE id = p_question_id AND status = 'published';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'QUESTION_NOT_FOUND';
  END IF;

  IF NOT (public.has_active_enrollment(v_q.course_id) OR public.is_admin() OR public.is_professor_of(v_q.course_id)) THEN
    RAISE EXCEPTION 'SUBSCRIPTION_REQUIRED';
  END IF;

  -- Reject empty payloads before consuming rate-limit attempts or returning explanations
  IF v_q.q_type = 'mcq' THEN
    v_submitted_opt := lower(trim(COALESCE(p_submitted->>'option_id', '')));
    IF v_submitted_opt = '' THEN
      RAISE EXCEPTION 'EMPTY_ANSWER';
    END IF;
  ELSIF v_q.q_type IN ('fill_blank', 'descriptive') THEN
    v_submitted_text := trim(COALESCE(p_submitted->>'text', ''));
    IF v_submitted_text = '' THEN
      RAISE EXCEPTION 'EMPTY_ANSWER';
    END IF;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('qpa:' || v_user_id::text || ':' || p_question_id::text));

  SELECT COUNT(*)::int INTO v_recent_attempts
  FROM public.question_practice_attempts
  WHERE user_id = v_user_id
    AND question_id = p_question_id
    AND attempted_at >= now() - interval '1 hour';

  IF v_recent_attempts >= 5 THEN
    RAISE EXCEPTION 'RATE_LIMIT_EXCEEDED';
  END IF;

  SELECT correct_payload, explanation
  INTO v_key
  FROM public.question_keys
  WHERE question_id = p_question_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'KEY_NOT_FOUND';
  END IF;

  IF v_q.q_type = 'mcq' THEN
    v_is_correct := v_submitted_opt =
                    lower(trim(COALESCE(v_key.correct_payload->>'correct_option_id', v_key.correct_payload->>'answer', '')));

  ELSIF v_q.q_type = 'true_false' THEN
    IF jsonb_typeof(p_submitted->'answer') = 'boolean' AND jsonb_typeof(v_key.correct_payload->'answer') = 'boolean' THEN
      v_is_correct := (p_submitted->>'answer')::boolean = (v_key.correct_payload->>'answer')::boolean;
    ELSE
      RAISE EXCEPTION 'EMPTY_ANSWER';
    END IF;

  ELSIF v_q.q_type = 'fill_blank' THEN
    v_submitted_text := lower(regexp_replace(trim(COALESCE(p_submitted->>'text', '')), '\s+', ' ', 'g'));
    v_correct_text := lower(regexp_replace(trim(COALESCE(v_key.correct_payload->>'answer', '')), '\s+', ' ', 'g'));
    IF v_submitted_text <> '' AND v_submitted_text = v_correct_text THEN
      v_is_correct := true;
    ELSIF jsonb_typeof(v_key.correct_payload->'accepted_answers') = 'array' THEN
      SELECT EXISTS (
        SELECT 1
        FROM jsonb_array_elements_text(v_key.correct_payload->'accepted_answers') AS acc
        WHERE lower(regexp_replace(trim(acc), '\s+', ' ', 'g')) = v_submitted_text
      ) INTO v_is_correct;
    END IF;

  ELSIF v_q.q_type = 'descriptive' THEN
    v_needs_self_review := true;
    v_is_correct := false;

  ELSIF v_q.q_type = 'image' THEN
    IF v_key.correct_payload ? 'correct_option_id' THEN
      v_submitted_opt := lower(trim(COALESCE(p_submitted->>'option_id', '')));
      IF v_submitted_opt = '' THEN
        RAISE EXCEPTION 'EMPTY_ANSWER';
      END IF;
      v_is_correct := v_submitted_opt =
                      lower(trim(COALESCE(v_key.correct_payload->>'correct_option_id', '')));
    ELSIF v_key.correct_payload ? 'answer' OR v_key.correct_payload ? 'accepted_answers' THEN
      v_submitted_text := lower(regexp_replace(trim(COALESCE(p_submitted->>'text', '')), '\s+', ' ', 'g'));
      IF v_submitted_text = '' THEN
        RAISE EXCEPTION 'EMPTY_ANSWER';
      END IF;
      v_correct_text := lower(regexp_replace(trim(COALESCE(v_key.correct_payload->>'answer', '')), '\s+', ' ', 'g'));
      IF v_submitted_text = v_correct_text THEN
        v_is_correct := true;
      ELSIF jsonb_typeof(v_key.correct_payload->'accepted_answers') = 'array' THEN
        SELECT EXISTS (
          SELECT 1
          FROM jsonb_array_elements_text(v_key.correct_payload->'accepted_answers') AS acc
          WHERE lower(regexp_replace(trim(acc), '\s+', ' ', 'g')) = v_submitted_text
        ) INTO v_is_correct;
      END IF;
    ELSE
      v_submitted_text := trim(COALESCE(p_submitted->>'text', ''));
      IF v_submitted_text = '' THEN
        RAISE EXCEPTION 'EMPTY_ANSWER';
      END IF;
      v_needs_self_review := true;
      v_is_correct := false;
    END IF;

  ELSIF v_q.q_type = 'matching' THEN
    IF jsonb_typeof(p_submitted->'pairs') = 'object' AND jsonb_typeof(v_key.correct_payload->'pairs') = 'object' THEN
      v_is_correct := (p_submitted->'pairs') = (v_key.correct_payload->'pairs');
    ELSE
      RAISE EXCEPTION 'EMPTY_ANSWER';
    END IF;

  ELSIF v_q.q_type = 'ordering' THEN
    IF jsonb_typeof(p_submitted->'order') = 'array' AND jsonb_typeof(v_key.correct_payload->'order') = 'array' THEN
      v_is_correct := (p_submitted->'order') = (v_key.correct_payload->'order');
    ELSE
      RAISE EXCEPTION 'EMPTY_ANSWER';
    END IF;

  ELSIF v_q.q_type = 'image_hotspot' THEN
    IF p_submitted ? 'zone_id' AND v_key.correct_payload ? 'zone_id' THEN
      v_submitted_opt := lower(trim(COALESCE(p_submitted->>'zone_id', '')));
      IF v_submitted_opt = '' THEN
        RAISE EXCEPTION 'EMPTY_ANSWER';
      END IF;
      v_is_correct := v_submitted_opt =
                      lower(trim(COALESCE(v_key.correct_payload->>'zone_id', '')));
    ELSIF jsonb_typeof(p_submitted->'x') = 'number'
      AND jsonb_typeof(p_submitted->'y') = 'number'
      AND jsonb_typeof(v_key.correct_payload->'zones') = 'array' THEN
      v_sub_x := (p_submitted->>'x')::numeric;
      v_sub_y := (p_submitted->>'y')::numeric;
      FOR v_zone IN SELECT * FROM jsonb_array_elements(v_key.correct_payload->'zones')
      LOOP
        v_dx := v_sub_x - COALESCE((v_zone->>'x')::numeric, -999);
        v_dy := v_sub_y - COALESCE((v_zone->>'y')::numeric, -999);
        v_r  := GREATEST(COALESCE((v_zone->>'radius')::numeric, 8), 1);
        IF (v_dx * v_dx + v_dy * v_dy) <= (v_r * v_r) THEN
          v_is_correct := true;
          EXIT;
        END IF;
      END LOOP;
    ELSE
      RAISE EXCEPTION 'EMPTY_ANSWER';
    END IF;
  END IF;

  INSERT INTO public.question_practice_attempts (user_id, course_id, question_id, is_correct)
  VALUES (v_user_id, v_q.course_id, p_question_id, v_is_correct);

  v_attempts_after := v_recent_attempts + 1;
  v_show_explanation := v_is_correct OR v_needs_self_review OR (v_attempts_after >= 5);

  RETURN jsonb_build_object(
    'is_correct', v_is_correct,
    'needs_self_review', v_needs_self_review,
    'explanation', CASE WHEN v_show_explanation THEN COALESCE(v_key.explanation, '') ELSE '' END,
    'remaining_attempts', GREATEST(5 - v_attempts_after, 0)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.grade_student_answer(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.grade_student_answer(uuid, jsonb) TO authenticated;
