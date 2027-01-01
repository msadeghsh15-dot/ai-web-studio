-- ============================================================
-- Migration 0002: Server-Side Grading, Visit Logging & Shadow Battle RPCs
-- Keeps question_keys 100% unreadable via student SELECT while enabling instant grading.
-- ============================================================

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
  v_is_correct boolean := false;
  v_submitted_text text;
  v_expected_text text;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, course_id, q_type, status
  INTO v_prompt
  FROM public.question_prompts
  WHERE id = p_question_id;

  IF NOT FOUND OR v_prompt.status <> 'published' THEN
    RAISE EXCEPTION 'Question not available';
  END IF;

  IF NOT (public.has_active_enrollment(v_prompt.course_id) OR public.is_admin() OR public.is_professor_of(v_prompt.course_id)) THEN
    RAISE EXCEPTION 'Active subscription required';
  END IF;

  SELECT correct_payload, explanation
  INTO v_key
  FROM public.question_keys
  WHERE question_id = p_question_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Answer key missing';
  END IF;

  IF v_prompt.q_type = 'mcq' THEN
    v_is_correct := (p_submitted->>'option_id') = COALESCE(v_key.correct_payload->>'correct_option_id', v_key.correct_payload->>'answer');
  ELSIF v_prompt.q_type = 'true_false' THEN
    v_is_correct := (p_submitted->>'answer')::boolean = (v_key.correct_payload->>'answer')::boolean;
  ELSIF v_prompt.q_type = 'fill_blank' THEN
    v_submitted_text := lower(trim(COALESCE(p_submitted->>'text', '')));
    v_expected_text := lower(trim(COALESCE(v_key.correct_payload->>'answer', '')));
    v_is_correct := (v_submitted_text <> '' AND v_submitted_text = v_expected_text)
      OR (
        jsonb_typeof(v_key.correct_payload->'accepted_answers') = 'array'
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements(v_key.correct_payload->'accepted_answers') AS grp,
               jsonb_array_elements_text(grp) AS ans
          WHERE lower(trim(ans)) = v_submitted_text
        )
      );
  ELSE
    -- For descriptive / matching / ordering / hotspot: exact JSON match or self-review
    v_is_correct := (p_submitted = v_key.correct_payload);
  END IF;

  RETURN jsonb_build_object(
    'question_id', p_question_id,
    'is_correct', v_is_correct,
    'correct_payload', v_key.correct_payload,
    'explanation', v_key.explanation
  );
END;
$$;

REVOKE ALL ON FUNCTION public.grade_student_answer(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.grade_student_answer(uuid, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.log_course_visit(p_course_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_today date := (now() AT TIME ZONE 'UTC')::date;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN;
  END IF;

  IF NOT public.has_active_enrollment(p_course_id) THEN
    RETURN;
  END IF;

  INSERT INTO public.course_access_logs (user_id, course_id, access_date, visit_count, last_seen_at)
  VALUES (v_user_id, p_course_id, v_today, 1, now())
  ON CONFLICT (user_id, course_id, access_date)
  DO UPDATE SET
    visit_count = public.course_access_logs.visit_count + 1,
    last_seen_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.log_course_visit(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_course_visit(uuid) TO authenticated;
