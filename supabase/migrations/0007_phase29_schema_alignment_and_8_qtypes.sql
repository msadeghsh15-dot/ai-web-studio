-- ============================================================
-- Migration 0007: Phase 2.9 — Schema Alignment, Atomic 4-Arg Import (AAL2),
-- Non-Rollback Invite Attempts, Cross-Course Flashcard Lock & All 8 Question Types
-- Closes Manus/Cue Rounds 10–12 & Muse Round 9
-- ============================================================

-- 1) Drop the mismatched 3-arg overload from 0006 and upgrade the real 4-arg AAL2 RPC
DROP FUNCTION IF EXISTS public.import_course_bundle_atomic(uuid, jsonb, text);

CREATE OR REPLACE FUNCTION public.import_course_bundle_atomic(
  p_course_id uuid,
  p_chapter_id uuid,
  p_payload jsonb,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_key text := NULLIF(trim(COALESCE(p_idempotency_key, '')), '');
  v_reserved text;
  v_item jsonb;
  v_qid uuid;
  v_sections_count int := 0;
  v_questions_count int := 0;
  v_flashcards_count int := 0;
  v_exam_night_count int := 0;
  v_uncertain_count int := 0;
  v_result jsonb;
BEGIN
  IF v_uid IS NULL OR NOT public.is_admin_aal2() THEN
    RAISE EXCEPTION 'ADMIN_AAL2_REQUIRED';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.chapters
    WHERE id = p_chapter_id AND course_id = p_course_id
  ) THEN
    RAISE EXCEPTION 'CHAPTER_COURSE_MISMATCH';
  END IF;

  -- Atomic idempotency reservation BEFORE any content inserts (eliminates concurrent import race)
  IF v_key IS NOT NULL THEN
    INSERT INTO public.idempotency_keys (actor_id, operation, idempotency_key, response_payload)
    VALUES (v_uid, 'bulk_import', v_key, jsonb_build_object('status', 'in_progress'))
    ON CONFLICT (actor_id, operation, idempotency_key) DO NOTHING
    RETURNING idempotency_key INTO v_reserved;

    IF v_reserved IS NULL THEN
      RAISE EXCEPTION 'DUPLICATE_IDEMPOTENCY_KEY';
    END IF;
  END IF;

  -- Insert study_sections
  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_payload->'sections', '[]'::jsonb))
  LOOP
    INSERT INTO public.study_sections (
      course_id, chapter_id, section_type, title, content_md, asset_path,
      source_ref, is_uncertain, uncertain_note, sort_order, status, created_by
    ) VALUES (
      p_course_id,
      p_chapter_id,
      COALESCE(v_item->>'section_type', 'summary'),
      trim(v_item->>'title'),
      v_item->>'content_md',
      NULLIF(trim(COALESCE(v_item->>'asset_path', '')), ''),
      trim(v_item->>'source_ref'),
      COALESCE((v_item->>'is_uncertain')::boolean, false),
      COALESCE(v_item->>'uncertain_note', ''),
      COALESCE((v_item->>'sort_order')::int, v_sections_count),
      'draft',
      v_uid
    );
    v_sections_count := v_sections_count + 1;
    IF COALESCE((v_item->>'is_uncertain')::boolean, false) THEN
      v_uncertain_count := v_uncertain_count + 1;
    END IF;
  END LOOP;

  -- Insert question_prompts + question_keys
  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_payload->'questions', '[]'::jsonb))
  LOOP
    INSERT INTO public.question_prompts (
      course_id, chapter_id, q_type, prompt, asset_path, prompt_payload,
      is_important, source_ref, is_uncertain, uncertain_note, status, created_by
    ) VALUES (
      p_course_id,
      p_chapter_id,
      v_item->>'q_type',
      v_item->>'prompt',
      NULLIF(trim(COALESCE(v_item->>'asset_path', '')), ''),
      COALESCE(v_item->'prompt_payload', '{}'::jsonb),
      COALESCE((v_item->>'is_important')::boolean, false),
      trim(v_item->>'source_ref'),
      COALESCE((v_item->>'is_uncertain')::boolean, false),
      COALESCE(v_item->>'uncertain_note', ''),
      'draft',
      v_uid
    )
    RETURNING id INTO v_qid;

    INSERT INTO public.question_keys (question_id, correct_payload, explanation)
    VALUES (
      v_qid,
      COALESCE(v_item->'correct_payload', '{}'::jsonb),
      COALESCE(v_item->>'explanation', '')
    );

    v_questions_count := v_questions_count + 1;
    IF COALESCE((v_item->>'is_uncertain')::boolean, false) THEN
      v_uncertain_count := v_uncertain_count + 1;
    END IF;
  END LOOP;

  -- Insert flashcards
  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_payload->'flashcards', '[]'::jsonb))
  LOOP
    INSERT INTO public.flashcards (
      course_id, chapter_id, front_text, front_asset_path, back_text, back_asset_path,
      is_bidirectional, source_ref, is_uncertain, status, created_by
    ) VALUES (
      p_course_id,
      p_chapter_id,
      v_item->>'front_text',
      NULLIF(trim(COALESCE(v_item->>'front_asset_path', '')), ''),
      v_item->>'back_text',
      NULLIF(trim(COALESCE(v_item->>'back_asset_path', '')), ''),
      COALESCE((v_item->>'is_bidirectional')::boolean, false),
      trim(v_item->>'source_ref'),
      COALESCE((v_item->>'is_uncertain')::boolean, false),
      'draft',
      v_uid
    );
    v_flashcards_count := v_flashcards_count + 1;
    IF COALESCE((v_item->>'is_uncertain')::boolean, false) THEN
      v_uncertain_count := v_uncertain_count + 1;
    END IF;
  END LOOP;

  -- Insert exam_night_items
  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_payload->'exam_night_items', '[]'::jsonb))
  LOOP
    INSERT INTO public.exam_night_items (
      course_id, chapter_id, kind, content_md, source_ref, is_uncertain, status, created_by
    ) VALUES (
      p_course_id,
      p_chapter_id,
      v_item->>'kind',
      v_item->>'content_md',
      trim(v_item->>'source_ref'),
      COALESCE((v_item->>'is_uncertain')::boolean, false),
      'draft',
      v_uid
    );
    v_exam_night_count := v_exam_night_count + 1;
    IF COALESCE((v_item->>'is_uncertain')::boolean, false) THEN
      v_uncertain_count := v_uncertain_count + 1;
    END IF;
  END LOOP;

  v_result := jsonb_build_object(
    'ok', true,
    'sections_count', v_sections_count,
    'questions_count', v_questions_count,
    'flashcards_count', v_flashcards_count,
    'exam_night_count', v_exam_night_count,
    'uncertain_count', v_uncertain_count
  );

  IF v_key IS NOT NULL THEN
    UPDATE public.idempotency_keys
    SET response_payload = v_result
    WHERE actor_id = v_uid
      AND operation = 'bulk_import'
      AND idempotency_key = v_key;
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_uid,
    'bulk_import_atomic',
    'chapters',
    p_chapter_id,
    v_result || jsonb_build_object(
      'course_id', p_course_id,
      'idempotency_key', v_key,
      'source_document_name', COALESCE(p_payload->>'source_document_name', '')
    )
  );

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.import_course_bundle_atomic(uuid, uuid, jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.import_course_bundle_atomic(uuid, uuid, jsonb, text) TO authenticated;

-- 2) Fix record_shadow_battle_attempt schema references (user_roles + question_prompts)
CREATE OR REPLACE FUNCTION public.record_shadow_battle_attempt(
  p_course_id uuid,
  p_question_ids jsonb,
  p_session_key uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_existing_score numeric(5,2);
  v_valid_qids uuid[];
  v_total_count int;
  v_verified_correct int;
  v_last_submit timestamptz;
  v_score numeric(5,2);
  v_benchmark jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  IF p_session_key IS NULL THEN
    RAISE EXCEPTION 'SESSION_KEY_REQUIRED';
  END IF;

  -- Check role from public.user_roles (profiles has no role column)
  SELECT role INTO v_role FROM public.user_roles WHERE user_id = v_uid;
  IF v_role IS DISTINCT FROM 'student' THEN
    RAISE EXCEPTION 'STUDENT_ROLE_REQUIRED';
  END IF;

  IF NOT public.has_active_enrollment(p_course_id) THEN
    RAISE EXCEPTION 'SUBSCRIPTION_REQUIRED';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('shadow:' || v_uid::text || ':' || p_course_id::text));

  SELECT score_percent INTO v_existing_score
  FROM public.exam_attempts
  WHERE user_id = v_uid
    AND course_id = p_course_id
    AND session_key = p_session_key
    AND mode = 'shadow_battle';

  IF FOUND THEN
    SELECT public.get_shadow_benchmark(p_course_id) INTO v_benchmark;
    RETURN jsonb_build_object(
      'recorded_score_percent', v_existing_score,
      'duplicate', true,
      'benchmark', v_benchmark
    );
  END IF;

  SELECT MAX(submitted_at) INTO v_last_submit
  FROM public.exam_attempts
  WHERE user_id = v_uid
    AND course_id = p_course_id
    AND mode = 'shadow_battle';

  IF v_last_submit IS NOT NULL AND v_last_submit > now() - interval '2 minutes' THEN
    RAISE EXCEPTION 'SHADOW_COOLDOWN_ACTIVE';
  END IF;

  IF jsonb_typeof(p_question_ids) <> 'array' THEN
    RAISE EXCEPTION 'INVALID_QUESTION_IDS';
  END IF;

  -- Validate against public.question_prompts (actual schema table)
  SELECT ARRAY_AGG(DISTINCT qp.id)
  INTO v_valid_qids
  FROM jsonb_array_elements_text(p_question_ids) AS raw_id
  JOIN public.question_prompts qp
    ON qp.id::text = raw_id
   AND qp.course_id = p_course_id
   AND qp.status = 'published';

  v_total_count := COALESCE(array_length(v_valid_qids, 1), 0);
  IF v_total_count < 1 OR v_total_count > 100 THEN
    RAISE EXCEPTION 'INVALID_QUESTION_SET';
  END IF;

  SELECT COUNT(DISTINCT qpa.question_id)::int
  INTO v_verified_correct
  FROM public.question_practice_attempts qpa
  WHERE qpa.user_id = v_uid
    AND qpa.course_id = p_course_id
    AND qpa.question_id = ANY(v_valid_qids)
    AND qpa.is_correct = true
    AND qpa.attempted_at >= GREATEST(
      now() - interval '2 hours',
      COALESCE(v_last_submit, to_timestamp(0))
    );

  v_score := ROUND((v_verified_correct::numeric / v_total_count::numeric) * 100, 2);

  INSERT INTO public.exam_attempts (
    user_id, course_id, mode, question_snapshot, status, score_percent, session_key, started_at, submitted_at
  ) VALUES (
    v_uid,
    p_course_id,
    'shadow_battle',
    to_jsonb(v_valid_qids),
    'submitted',
    v_score,
    p_session_key,
    now(),
    now()
  );

  SELECT public.get_shadow_benchmark(p_course_id) INTO v_benchmark;

  RETURN jsonb_build_object(
    'recorded_score_percent', v_score,
    'duplicate', false,
    'benchmark', v_benchmark
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_shadow_battle_attempt(uuid, jsonb, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_shadow_battle_attempt(uuid, jsonb, uuid) TO authenticated;

-- 3) Fix create_user_flashcard advisory lock to per-user (closes cross-course daily cap race)
CREATE OR REPLACE FUNCTION public.create_user_flashcard(
  p_course_id uuid,
  p_front_text text,
  p_back_text text,
  p_submit_official boolean DEFAULT false
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_front text := trim(COALESCE(p_front_text, ''));
  v_back text := trim(COALESCE(p_back_text, ''));
  v_total_in_course int := 0;
  v_daily_count int := 0;
  v_daily_official int := 0;
  v_new_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  IF length(v_front) < 2 OR length(v_front) > 1000 OR length(v_back) < 2 OR length(v_back) > 2000 THEN
    RAISE EXCEPTION 'INVALID_FLASHCARD_TEXT';
  END IF;

  IF NOT (public.has_active_enrollment(p_course_id) OR public.is_admin() OR public.is_professor_of(p_course_id)) THEN
    RAISE EXCEPTION 'SUBSCRIPTION_REQUIRED';
  END IF;

  -- Per-user transaction lock prevents bypassing daily caps across concurrent courses
  PERFORM pg_advisory_xact_lock(hashtext('ufc_user:' || v_uid::text));

  SELECT COUNT(*)::int INTO v_total_in_course
  FROM public.user_flashcards
  WHERE user_id = v_uid AND course_id = p_course_id;

  IF v_total_in_course >= 200 THEN
    RAISE EXCEPTION 'COURSE_FLASHCARD_LIMIT_REACHED';
  END IF;

  SELECT COUNT(*)::int INTO v_daily_count
  FROM public.user_flashcards
  WHERE user_id = v_uid AND created_at >= now() - interval '24 hours';

  IF v_daily_count >= 30 THEN
    RAISE EXCEPTION 'DAILY_FLASHCARD_LIMIT_REACHED';
  END IF;

  IF COALESCE(p_submit_official, false) THEN
    SELECT COUNT(*)::int INTO v_daily_official
    FROM public.user_flashcards
    WHERE user_id = v_uid
      AND submitted_for_official = true
      AND created_at >= now() - interval '24 hours';

    IF v_daily_official >= 10 THEN
      RAISE EXCEPTION 'DAILY_OFFICIAL_SUGGESTION_LIMIT_REACHED';
    END IF;
  END IF;

  INSERT INTO public.user_flashcards (user_id, course_id, front_text, back_text, submitted_for_official)
  VALUES (v_uid, p_course_id, v_front, v_back, COALESCE(p_submit_official, false))
  RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_user_flashcard(uuid, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_user_flashcard(uuid, text, text, boolean) TO authenticated;

-- 4) Fix redeem_professor_invite so attempts_used COMMITS on identity mismatch (no rollback)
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

    -- Return structured failure instead of RAISE EXCEPTION so attempts_used COMMITS!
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
        INSERT INTO public.professor_course_assignments (professor_id, course_id, status)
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

-- 5) Upgrade grade_student_answer to support ALL 8 question types
--    (mcq, true_false, fill_blank, descriptive, image, matching, ordering, image_hotspot)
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
    v_is_correct := lower(trim(COALESCE(p_submitted->>'option_id', ''))) =
                    lower(trim(COALESCE(v_key.correct_payload->>'correct_option_id', v_key.correct_payload->>'answer', '')));

  ELSIF v_q.q_type = 'true_false' THEN
    IF jsonb_typeof(p_submitted->'answer') = 'boolean' AND jsonb_typeof(v_key.correct_payload->'answer') = 'boolean' THEN
      v_is_correct := (p_submitted->>'answer')::boolean = (v_key.correct_payload->>'answer')::boolean;
    ELSE
      v_is_correct := false;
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
    -- Image question supports option_id (image MCQ), text (short answer), or self-review
    IF v_key.correct_payload ? 'correct_option_id' THEN
      v_is_correct := lower(trim(COALESCE(p_submitted->>'option_id', ''))) =
                      lower(trim(COALESCE(v_key.correct_payload->>'correct_option_id', '')));
    ELSIF v_key.correct_payload ? 'answer' OR v_key.correct_payload ? 'accepted_answers' THEN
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
    ELSE
      v_needs_self_review := true;
      v_is_correct := false;
    END IF;

  ELSIF v_q.q_type = 'matching' THEN
    -- Exact JSONB object equality on pairs map { leftId: rightId }
    IF jsonb_typeof(p_submitted->'pairs') = 'object' AND jsonb_typeof(v_key.correct_payload->'pairs') = 'object' THEN
      v_is_correct := (p_submitted->'pairs') = (v_key.correct_payload->'pairs');
    ELSE
      v_is_correct := false;
    END IF;

  ELSIF v_q.q_type = 'ordering' THEN
    -- Exact ordered JSONB array equality on item IDs ["id1", "id2", ...]
    IF jsonb_typeof(p_submitted->'order') = 'array' AND jsonb_typeof(v_key.correct_payload->'order') = 'array' THEN
      v_is_correct := (p_submitted->'order') = (v_key.correct_payload->'order');
    ELSE
      v_is_correct := false;
    END IF;

  ELSIF v_q.q_type = 'image_hotspot' THEN
    -- Supports keyboard-accessible zone_id OR normalized (x, y) 0..100 click inside target circle(s)
    IF p_submitted ? 'zone_id' AND v_key.correct_payload ? 'zone_id' THEN
      v_is_correct := lower(trim(COALESCE(p_submitted->>'zone_id', ''))) =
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
      v_is_correct := false;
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
