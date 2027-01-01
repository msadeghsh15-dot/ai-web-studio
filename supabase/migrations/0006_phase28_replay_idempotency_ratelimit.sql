-- ============================================================
-- Migration 0006: Phase 2.8 — Shadow Battle Anti-Replay, Atomic Import Idempotency,
-- Flashcard Rate Limits & Small-Cohort Benchmark Privacy
-- Addresses Manus/Cue Round 6 (#3, #4) & Muse Round 7 (#4)
-- ============================================================

-- 1) Dedicated idempotency_keys table with composite PK to eliminate concurrent bulk import races
CREATE TABLE IF NOT EXISTS public.idempotency_keys (
  actor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  operation text NOT NULL,
  idempotency_key text NOT NULL,
  response_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (actor_id, operation, idempotency_key)
);

ALTER TABLE public.idempotency_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "idempotency_keys_admin_only" ON public.idempotency_keys;
CREATE POLICY "idempotency_keys_admin_only"
  ON public.idempotency_keys
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Update import_course_bundle_atomic to reserve idempotency key atomically BEFORE inserting content
CREATE OR REPLACE FUNCTION public.import_course_bundle_atomic(
  p_course_id uuid,
  p_bundle jsonb,
  p_idempotency_key text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_reserved text;
  v_existing_resp jsonb;
  v_ch jsonb;
  v_sec jsonb;
  v_q jsonb;
  v_fc jsonb;
  v_chapter_id uuid;
  v_chapters_added int := 0;
  v_sections_added int := 0;
  v_questions_added int := 0;
  v_flashcards_added int := 0;
  v_result jsonb;
BEGIN
  IF v_actor IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'ADMIN_REQUIRED';
  END IF;

  IF p_idempotency_key IS NULL OR length(trim(p_idempotency_key)) < 8 OR length(p_idempotency_key) > 128 THEN
    RAISE EXCEPTION 'INVALID_IDEMPOTENCY_KEY';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.courses WHERE id = p_course_id) THEN
    RAISE EXCEPTION 'COURSE_NOT_FOUND';
  END IF;

  -- Atomic reservation inside the transaction prevents parallel duplicate imports
  INSERT INTO public.idempotency_keys (actor_id, operation, idempotency_key, response_payload)
  VALUES (v_actor, 'bulk_import', trim(p_idempotency_key), jsonb_build_object('status', 'in_progress'))
  ON CONFLICT (actor_id, operation, idempotency_key) DO NOTHING
  RETURNING idempotency_key INTO v_reserved;

  IF v_reserved IS NULL THEN
    SELECT response_payload INTO v_existing_resp
    FROM public.idempotency_keys
    WHERE actor_id = v_actor
      AND operation = 'bulk_import'
      AND idempotency_key = trim(p_idempotency_key);

    RETURN COALESCE(v_existing_resp, jsonb_build_object('ok', true, 'duplicate', true))
      || jsonb_build_object('duplicate', true);
  END IF;

  FOR v_ch IN SELECT * FROM jsonb_array_elements(COALESCE(p_bundle->'chapters', '[]'::jsonb))
  LOOP
    INSERT INTO public.chapters (course_id, title, sort_order, status)
    VALUES (
      p_course_id,
      trim(v_ch->>'title'),
      COALESCE((v_ch->>'sort_order')::int, v_chapters_added + 1),
      'draft'
    )
    RETURNING id INTO v_chapter_id;
    v_chapters_added := v_chapters_added + 1;

    FOR v_sec IN SELECT * FROM jsonb_array_elements(COALESCE(v_ch->'study_sections', '[]'::jsonb))
    LOOP
      INSERT INTO public.study_sections (
        course_id, chapter_id, title, section_type, content_md, source_ref, is_uncertain, status
      ) VALUES (
        p_course_id,
        v_chapter_id,
        trim(v_sec->>'title'),
        COALESCE(v_sec->>'section_type', 'summary'),
        v_sec->>'content_md',
        trim(v_sec->>'source_ref'),
        COALESCE((v_sec->>'is_uncertain')::boolean, false),
        'draft'
      );
      v_sections_added := v_sections_added + 1;
    END LOOP;

    FOR v_q IN SELECT * FROM jsonb_array_elements(COALESCE(v_ch->'questions', '[]'::jsonb))
    LOOP
      DECLARE
        v_qid uuid;
      BEGIN
        INSERT INTO public.questions (
          course_id, chapter_id, q_type, prompt, prompt_payload, source_ref, is_uncertain, status
        ) VALUES (
          p_course_id,
          v_chapter_id,
          v_q->>'q_type',
          v_q->>'prompt',
          COALESCE(v_q->'prompt_payload', '{}'::jsonb),
          trim(v_q->>'source_ref'),
          COALESCE((v_q->>'is_uncertain')::boolean, false),
          'draft'
        )
        RETURNING id INTO v_qid;

        INSERT INTO public.question_keys (question_id, correct_payload, explanation)
        VALUES (
          v_qid,
          COALESCE(v_q->'correct_payload', '{}'::jsonb),
          COALESCE(v_q->>'explanation', '')
        );
        v_questions_added := v_questions_added + 1;
      END;
    END LOOP;

    FOR v_fc IN SELECT * FROM jsonb_array_elements(COALESCE(v_ch->'flashcards', '[]'::jsonb))
    LOOP
      INSERT INTO public.flashcards (
        course_id, chapter_id, front_text, back_text, source_ref, status
      ) VALUES (
        p_course_id,
        v_chapter_id,
        v_fc->>'front_text',
        v_fc->>'back_text',
        trim(v_fc->>'source_ref'),
        'draft'
      );
      v_flashcards_added := v_flashcards_added + 1;
    END LOOP;
  END LOOP;

  v_result := jsonb_build_object(
    'ok', true,
    'duplicate', false,
    'chapters_added', v_chapters_added,
    'sections_added', v_sections_added,
    'questions_added', v_questions_added,
    'flashcards_added', v_flashcards_added
  );

  UPDATE public.idempotency_keys
  SET response_payload = v_result
  WHERE actor_id = v_actor
    AND operation = 'bulk_import'
    AND idempotency_key = trim(p_idempotency_key);

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_actor,
    'bulk_import_atomic',
    'courses',
    p_course_id,
    v_result || jsonb_build_object('idempotency_key', trim(p_idempotency_key))
  );

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.import_course_bundle_atomic(uuid, jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.import_course_bundle_atomic(uuid, jsonb, text) TO authenticated;

-- 2) Shadow Battle Anti-Replay, Student-Only Enforcement & Server-Computed Scoring
ALTER TABLE public.exam_attempts
  ADD COLUMN IF NOT EXISTS session_key uuid;

CREATE UNIQUE INDEX IF NOT EXISTS idx_exam_attempts_shadow_session_unique
  ON public.exam_attempts (user_id, course_id, session_key)
  WHERE session_key IS NOT NULL;

-- Drop old 4-arg signature to prevent bypassing the new anti-replay 3-arg RPC
DROP FUNCTION IF EXISTS public.record_shadow_battle_attempt(uuid, jsonb, int, int);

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

  -- Only students with an active enrollment can record class shadow benchmarks
  SELECT role INTO v_role FROM public.profiles WHERE id = v_uid;
  IF v_role IS DISTINCT FROM 'student' THEN
    RAISE EXCEPTION 'STUDENT_ROLE_REQUIRED';
  END IF;

  IF NOT public.has_active_enrollment(p_course_id) THEN
    RAISE EXCEPTION 'SUBSCRIPTION_REQUIRED';
  END IF;

  -- Serialize concurrent submits by the same student for this course
  PERFORM pg_advisory_xact_lock(hashtext('shadow:' || v_uid::text || ':' || p_course_id::text));

  -- Idempotency check: if this session_key was already recorded, return existing score without re-inserting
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

  -- Anti-replay cooldown: at most 1 finalized shadow battle per 2 minutes per course
  SELECT MAX(submitted_at) INTO v_last_submit
  FROM public.exam_attempts
  WHERE user_id = v_uid
    AND course_id = p_course_id
    AND mode = 'shadow_battle';

  IF v_last_submit IS NOT NULL AND v_last_submit > now() - interval '2 minutes' THEN
    RAISE EXCEPTION 'SHADOW_COOLDOWN_ACTIVE';
  END IF;

  -- Validate that p_question_ids is a JSON array of 1..100 distinct published questions in this course
  IF jsonb_typeof(p_question_ids) <> 'array' THEN
    RAISE EXCEPTION 'INVALID_QUESTION_IDS';
  END IF;

  SELECT ARRAY_AGG(DISTINCT q.id)
  INTO v_valid_qids
  FROM jsonb_array_elements_text(p_question_ids) AS raw_id
  JOIN public.questions q
    ON q.id::text = raw_id
   AND q.course_id = p_course_id
   AND q.status = 'published';

  v_total_count := COALESCE(array_length(v_valid_qids, 1), 0);
  IF v_total_count < 1 OR v_total_count > 100 THEN
    RAISE EXCEPTION 'INVALID_QUESTION_SET';
  END IF;

  -- Compute score STRICTLY server-side from attempts recorded AFTER the student's previous shadow battle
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

-- 3) Small-cohort privacy threshold (>= 3 distinct students) in get_shadow_benchmark
CREATE OR REPLACE FUNCTION public.get_shadow_benchmark(p_course_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_distinct_students int := 0;
  v_attempt_count int := 0;
  v_avg numeric(5,2) := 0;
  v_top numeric(5,2) := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  IF NOT (public.has_active_enrollment(p_course_id) OR public.is_admin() OR public.is_professor_of(p_course_id)) THEN
    RAISE EXCEPTION 'SUBSCRIPTION_REQUIRED';
  END IF;

  SELECT
    COUNT(DISTINCT user_id)::int,
    COUNT(*)::int,
    COALESCE(ROUND(AVG(score_percent)::numeric, 2), 0),
    COALESCE(MAX(score_percent), 0)
  INTO v_distinct_students, v_attempt_count, v_avg, v_top
  FROM public.exam_attempts
  WHERE course_id = p_course_id
    AND mode = 'shadow_battle'
    AND status = 'submitted';

  -- Minimum cohort privacy: hide aggregate class stats until >= 3 distinct students participate
  IF v_distinct_students < 3 THEN
    RETURN jsonb_build_object(
      'attempt_count', 0,
      'avg_score_percent', 0,
      'top_score_percent', 0,
      'cohort_ready', false
    );
  END IF;

  RETURN jsonb_build_object(
    'attempt_count', v_attempt_count,
    'avg_score_percent', v_avg,
    'top_score_percent', v_top,
    'cohort_ready', true
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_shadow_benchmark(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_shadow_benchmark(uuid) TO authenticated;

-- 4) Rate limits & per-course caps on create_user_flashcard (prevents admin queue spam)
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

  PERFORM pg_advisory_xact_lock(hashtext('ufc:' || v_uid::text || ':' || p_course_id::text));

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
