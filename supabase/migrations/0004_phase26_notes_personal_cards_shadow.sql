-- ============================================================
-- Migration 0004: Phase 2.6 — Personal Notes, Personal Flashcards & Shadow Battle Persistence
-- ============================================================

-- 1) Save/update student personal note per study section
CREATE OR REPLACE FUNCTION public.upsert_user_note(
  p_section_id uuid,
  p_note_md text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_course_id uuid;
  v_trimmed text := trim(COALESCE(p_note_md, ''));
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  IF length(v_trimmed) > 5000 THEN
    RAISE EXCEPTION 'NOTE_TOO_LONG';
  END IF;

  SELECT course_id INTO v_course_id
  FROM public.study_sections
  WHERE id = p_section_id AND status = 'published';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SECTION_NOT_FOUND';
  END IF;

  IF NOT (public.has_active_enrollment(v_course_id) OR public.is_admin() OR public.is_professor_of(v_course_id)) THEN
    RAISE EXCEPTION 'SUBSCRIPTION_REQUIRED';
  END IF;

  IF v_trimmed = '' THEN
    DELETE FROM public.user_notes
    WHERE user_id = v_uid AND section_id = p_section_id;
    RETURN jsonb_build_object('ok', true, 'deleted', true);
  END IF;

  INSERT INTO public.user_notes (user_id, section_id, note_md, updated_at)
  VALUES (v_uid, p_section_id, v_trimmed, now())
  ON CONFLICT (user_id, section_id) DO UPDATE SET
    note_md = EXCLUDED.note_md,
    updated_at = now();

  RETURN jsonb_build_object('ok', true, 'deleted', false);
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_user_note(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.upsert_user_note(uuid, text) TO authenticated;

-- 2) Create a personal student flashcard (with optional submission for official review)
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

  INSERT INTO public.user_flashcards (user_id, course_id, front_text, back_text, submitted_for_official)
  VALUES (v_uid, p_course_id, v_front, v_back, COALESCE(p_submit_official, false))
  RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_user_flashcard(uuid, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_user_flashcard(uuid, text, text, boolean) TO authenticated;

-- 3) Record completed Shadow Battle attempt and return updated real course benchmark
CREATE OR REPLACE FUNCTION public.record_shadow_battle_attempt(
  p_course_id uuid,
  p_question_ids jsonb,
  p_correct_count int,
  p_total_count int
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_score numeric(5,2);
  v_verified_correct int := 0;
  v_benchmark jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  IF NOT (public.has_active_enrollment(p_course_id) OR public.is_admin() OR public.is_professor_of(p_course_id)) THEN
    RAISE EXCEPTION 'SUBSCRIPTION_REQUIRED';
  END IF;

  IF p_total_count IS NULL OR p_total_count < 1 OR p_total_count > 100 THEN
    RAISE EXCEPTION 'INVALID_TOTAL_COUNT';
  END IF;

  IF p_correct_count IS NULL OR p_correct_count < 0 OR p_correct_count > p_total_count THEN
    RAISE EXCEPTION 'INVALID_CORRECT_COUNT';
  END IF;

  -- Server-side cross-check: cap reported correct count by actual recent correct attempts in this course
  SELECT COUNT(DISTINCT question_id)::int
  INTO v_verified_correct
  FROM public.question_practice_attempts
  WHERE user_id = v_uid
    AND course_id = p_course_id
    AND is_correct = true
    AND attempted_at >= now() - interval '2 hours';

  v_score := ROUND((LEAST(p_correct_count, GREATEST(v_verified_correct, 0))::numeric / p_total_count::numeric) * 100, 2);

  INSERT INTO public.exam_attempts (
    user_id, course_id, mode, question_snapshot, status, score_percent, started_at, submitted_at
  ) VALUES (
    v_uid,
    p_course_id,
    'shadow_battle',
    COALESCE(p_question_ids, '[]'::jsonb),
    'submitted',
    v_score,
    now(),
    now()
  );

  SELECT public.get_shadow_benchmark(p_course_id) INTO v_benchmark;

  RETURN jsonb_build_object(
    'recorded_score_percent', v_score,
    'benchmark', v_benchmark
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_shadow_battle_attempt(uuid, jsonb, int, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_shadow_battle_attempt(uuid, jsonb, int, int) TO authenticated;
