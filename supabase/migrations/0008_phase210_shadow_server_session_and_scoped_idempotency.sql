-- ============================================================
-- Migration 0008: Phase 2.10 — Server-Issued Shadow Battle Sessions
-- & Course/Chapter-Scoped Idempotency Keys
-- Closes Muse Round 13 (#1, #2) & Manus/Cue Round 13 Shadow Binding
-- ============================================================

-- 1) Server-issued Shadow Battle sessions table
CREATE TABLE IF NOT EXISTS public.shadow_battle_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  question_ids uuid[] NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  score_percent numeric(5,2)
);

CREATE INDEX IF NOT EXISTS idx_shadow_battle_sessions_user_course
  ON public.shadow_battle_sessions (user_id, course_id, started_at DESC);

ALTER TABLE public.shadow_battle_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "shadow_sessions_select_own" ON public.shadow_battle_sessions;
CREATE POLICY "shadow_sessions_select_own"
  ON public.shadow_battle_sessions
  FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- Drop old client-supplied question-list RPC so clients cannot cherry-pick questions
DROP FUNCTION IF EXISTS public.record_shadow_battle_attempt(uuid, jsonb, uuid);

-- Start a server-issued Shadow Battle round with a fixed snapshot of published questions
CREATE OR REPLACE FUNCTION public.start_shadow_battle_session(p_course_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_qids uuid[];
  v_session_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  SELECT role INTO v_role FROM public.user_roles WHERE user_id = v_uid;
  IF v_role IS DISTINCT FROM 'student' THEN
    RAISE EXCEPTION 'STUDENT_ROLE_REQUIRED';
  END IF;

  IF NOT public.has_active_enrollment(p_course_id) THEN
    RAISE EXCEPTION 'SUBSCRIPTION_REQUIRED';
  END IF;

  -- Server selects up to 10 published auto-gradable questions for this course
  SELECT ARRAY_AGG(id)
  INTO v_qids
  FROM (
    SELECT id
    FROM public.question_prompts
    WHERE course_id = p_course_id
      AND status = 'published'
      AND q_type IN ('mcq', 'true_false', 'fill_blank', 'matching', 'ordering', 'image_hotspot', 'image')
    ORDER BY random()
    LIMIT 10
  ) sub;

  IF v_qids IS NULL OR COALESCE(array_length(v_qids, 1), 0) = 0 THEN
    RAISE EXCEPTION 'NO_SHADOW_QUESTIONS_AVAILABLE';
  END IF;

  INSERT INTO public.shadow_battle_sessions (user_id, course_id, question_ids, started_at)
  VALUES (v_uid, p_course_id, v_qids, now())
  RETURNING id INTO v_session_id;

  RETURN jsonb_build_object(
    'session_id', v_session_id,
    'question_ids', to_jsonb(v_qids)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.start_shadow_battle_session(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.start_shadow_battle_session(uuid) TO authenticated;

-- Finish a server-issued Shadow Battle round: scores ONLY attempts recorded AFTER session.started_at
-- on the exact server-assigned question_ids snapshot
CREATE OR REPLACE FUNCTION public.finish_shadow_battle_session(p_session_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_sess record;
  v_total int;
  v_verified_correct int;
  v_last_submit timestamptz;
  v_score numeric(5,2);
  v_benchmark jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  SELECT role INTO v_role FROM public.user_roles WHERE user_id = v_uid;
  IF v_role IS DISTINCT FROM 'student' THEN
    RAISE EXCEPTION 'STUDENT_ROLE_REQUIRED';
  END IF;

  SELECT * INTO v_sess
  FROM public.shadow_battle_sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF NOT FOUND OR v_sess.user_id <> v_uid THEN
    RAISE EXCEPTION 'SHADOW_SESSION_NOT_FOUND';
  END IF;

  IF NOT public.has_active_enrollment(v_sess.course_id) THEN
    RAISE EXCEPTION 'SUBSCRIPTION_REQUIRED';
  END IF;

  -- Idempotent finalize: return recorded score if already finished
  IF v_sess.finished_at IS NOT NULL THEN
    SELECT public.get_shadow_benchmark(v_sess.course_id) INTO v_benchmark;
    RETURN jsonb_build_object(
      'recorded_score_percent', v_sess.score_percent,
      'duplicate', true,
      'benchmark', v_benchmark
    );
  END IF;

  -- Expire stale sessions older than 2 hours
  IF v_sess.started_at < now() - interval '2 hours' THEN
    RAISE EXCEPTION 'SHADOW_SESSION_EXPIRED';
  END IF;

  -- 2-minute anti-spam cooldown per course
  SELECT MAX(submitted_at) INTO v_last_submit
  FROM public.exam_attempts
  WHERE user_id = v_uid
    AND course_id = v_sess.course_id
    AND mode = 'shadow_battle';

  IF v_last_submit IS NOT NULL AND v_last_submit > now() - interval '2 minutes' THEN
    RAISE EXCEPTION 'SHADOW_COOLDOWN_ACTIVE';
  END IF;

  v_total := COALESCE(array_length(v_sess.question_ids, 1), 0);
  IF v_total < 1 THEN
    RAISE EXCEPTION 'INVALID_QUESTION_SET';
  END IF;

  -- Strictly count ONLY correct attempts made AFTER this session started on its exact server snapshot
  SELECT COUNT(DISTINCT qpa.question_id)::int
  INTO v_verified_correct
  FROM public.question_practice_attempts qpa
  WHERE qpa.user_id = v_uid
    AND qpa.course_id = v_sess.course_id
    AND qpa.question_id = ANY(v_sess.question_ids)
    AND qpa.is_correct = true
    AND qpa.attempted_at >= v_sess.started_at;

  v_score := ROUND((v_verified_correct::numeric / v_total::numeric) * 100, 2);

  UPDATE public.shadow_battle_sessions
  SET finished_at = now(),
      score_percent = v_score
  WHERE id = v_sess.id;

  INSERT INTO public.exam_attempts (
    user_id, course_id, mode, question_snapshot, status, score_percent, session_key, started_at, submitted_at
  ) VALUES (
    v_uid,
    v_sess.course_id,
    'shadow_battle',
    to_jsonb(v_sess.question_ids),
    'submitted',
    v_score,
    v_sess.id,
    v_sess.started_at,
    now()
  );

  SELECT public.get_shadow_benchmark(v_sess.course_id) INTO v_benchmark;

  RETURN jsonb_build_object(
    'recorded_score_percent', v_score,
    'duplicate', false,
    'benchmark', v_benchmark
  );
END;
$$;

REVOKE ALL ON FUNCTION public.finish_shadow_battle_session(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.finish_shadow_battle_session(uuid) TO authenticated;

-- 2) Scope bulk import idempotency key to (course_id, chapter_id, key) so different chapters never collide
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
  v_raw_key text := NULLIF(trim(COALESCE(p_idempotency_key, '')), '');
  v_scoped_key text := CASE
    WHEN v_raw_key IS NOT NULL THEN p_course_id::text || ':' || p_chapter_id::text || ':' || v_raw_key
    ELSE NULL
  END;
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

  IF v_scoped_key IS NOT NULL THEN
    INSERT INTO public.idempotency_keys (actor_id, operation, idempotency_key, response_payload)
    VALUES (v_uid, 'bulk_import', v_scoped_key, jsonb_build_object('status', 'in_progress'))
    ON CONFLICT (actor_id, operation, idempotency_key) DO NOTHING
    RETURNING idempotency_key INTO v_reserved;

    IF v_reserved IS NULL THEN
      RAISE EXCEPTION 'DUPLICATE_IDEMPOTENCY_KEY';
    END IF;
  END IF;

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

  IF v_scoped_key IS NOT NULL THEN
    UPDATE public.idempotency_keys
    SET response_payload = v_result
    WHERE actor_id = v_uid
      AND operation = 'bulk_import'
      AND idempotency_key = v_scoped_key;
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_uid,
    'bulk_import_atomic',
    'chapters',
    p_chapter_id,
    v_result || jsonb_build_object(
      'course_id', p_course_id,
      'idempotency_key', v_scoped_key,
      'source_document_name', COALESCE(p_payload->>'source_document_name', '')
    )
  );

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.import_course_bundle_atomic(uuid, uuid, jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.import_course_bundle_atomic(uuid, uuid, jsonb, text) TO authenticated;
