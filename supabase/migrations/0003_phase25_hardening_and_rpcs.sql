-- ============================================================
-- Migration 0003: Phase 2.5 Hardening, Atomic RPCs, Real SM-2 & Session Verification
-- Closes Muse Round 4 & Round 5 security, atomicity, timezone, and anti-leak findings.
-- ============================================================

-- 1) Track per-question practice attempts (enables rate limiting + stops brute-force)
CREATE TABLE IF NOT EXISTS public.question_practice_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.question_prompts(id) ON DELETE CASCADE,
  is_correct boolean NOT NULL,
  attempted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_qpa_user_question_time
  ON public.question_practice_attempts (user_id, question_id, attempted_at DESC);

ALTER TABLE public.question_practice_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "qpa_select_own" ON public.question_practice_attempts;
CREATE POLICY "qpa_select_own" ON public.question_practice_attempts
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin_aal2());

-- 2) Hardened server-side grading RPC:
--    - NEVER leaks correct_payload
--    - Enforces max 5 attempts per question per hour (anti-bruteforce)
--    - Safe JSON parsing (no crash on malformed boolean/array input)
--    - Records every attempt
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
  v_max_attempts constant int := 5;
  v_is_correct boolean := false;
  v_needs_self_review boolean := false;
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

  RETURN jsonb_build_object(
    'question_id', p_question_id,
    'is_correct', v_is_correct,
    'needs_self_review', v_needs_self_review,
    'explanation', COALESCE(v_key.explanation, ''),
    'attempts_used', v_recent_attempts + 1,
    'remaining_attempts', GREATEST(0, v_max_attempts - (v_recent_attempts + 1))
  );
END;
$$;

REVOKE ALL ON FUNCTION public.grade_student_answer(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.grade_student_answer(uuid, jsonb) TO authenticated;

-- 3) Fix log_course_visit: Asia/Tehran timezone + 5-minute cooldown against refresh inflation
CREATE OR REPLACE FUNCTION public.log_course_visit(p_course_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_today date := (now() AT TIME ZONE 'Asia/Tehran')::date;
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
    visit_count = CASE
      WHEN public.course_access_logs.last_seen_at < now() - interval '5 minutes'
        THEN public.course_access_logs.visit_count + 1
      ELSE public.course_access_logs.visit_count
    END,
    last_seen_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.log_course_visit(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_course_visit(uuid) TO authenticated;

-- 4) Single-device session verification & revocation RPCs
CREATE OR REPLACE FUNCTION public.verify_active_session(p_session_token text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_stored_hash text;
  v_incoming_hash text;
BEGIN
  IF v_uid IS NULL OR p_session_token IS NULL OR length(p_session_token) < 16 THEN
    RETURN false;
  END IF;

  SELECT session_token_hash INTO v_stored_hash
  FROM public.active_sessions
  WHERE user_id = v_uid;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  v_incoming_hash := encode(digest(p_session_token, 'sha256'), 'hex');
  RETURN v_stored_hash = v_incoming_hash;
END;
$$;

REVOKE ALL ON FUNCTION public.verify_active_session(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_active_session(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.revoke_active_session()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  DELETE FROM public.active_sessions WHERE user_id = v_uid;

  INSERT INTO public.session_audit_logs (user_id, event_type, device_label)
  VALUES (v_uid, 'logout', 'user_logout');
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_active_session() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.revoke_active_session() TO authenticated;

-- 5) SQL-aggregated professor monthly report (no 1000-row cap, PII minimized, audit logged)
CREATE OR REPLACE FUNCTION public.get_professor_monthly_report(
  p_course_id uuid,
  p_year int,
  p_month int,
  p_is_export boolean DEFAULT false
)
RETURNS TABLE (
  user_id uuid,
  full_name text,
  masked_phone text,
  active_days int,
  total_visits int,
  last_seen_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_start date;
  v_end date;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  IF p_year < 2020 OR p_year > 2100 OR p_month < 1 OR p_month > 12 THEN
    RAISE EXCEPTION 'INVALID_MONTH';
  END IF;

  IF NOT (public.is_admin() OR public.is_professor_of(p_course_id)) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  v_start := make_date(p_year, p_month, 1);
  v_end := (v_start + interval '1 month')::date;

  IF p_is_export THEN
    INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
    VALUES (
      v_uid,
      'export_monthly_report_csv',
      'courses',
      p_course_id,
      jsonb_build_object('year', p_year, 'month', p_month)
    );
  END IF;

  RETURN QUERY
  SELECT
    l.user_id,
    COALESCE(p.full_name, 'نامشخص')::text AS full_name,
    CASE
      WHEN p.phone IS NULL OR length(trim(p.phone)) < 7 THEN '—'
      ELSE left(trim(p.phone), 4) || '***' || right(trim(p.phone), 4)
    END::text AS masked_phone,
    COUNT(DISTINCT l.access_date)::int AS active_days,
    COALESCE(SUM(l.visit_count), 0)::int AS total_visits,
    MAX(l.last_seen_at) AS last_seen_at
  FROM public.course_access_logs l
  LEFT JOIN public.profiles p ON p.id = l.user_id
  WHERE l.course_id = p_course_id
    AND l.access_date >= v_start
    AND l.access_date < v_end
  GROUP BY l.user_id, p.full_name, p.phone
  ORDER BY active_days DESC, total_visits DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_professor_monthly_report(uuid, int, int, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_professor_monthly_report(uuid, int, int, boolean) TO authenticated;

-- 6) Transactional & idempotent bulk JSON import RPC (all-or-nothing)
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
  v_item jsonb;
  v_qid uuid;
  v_sections_count int := 0;
  v_questions_count int := 0;
  v_flashcards_count int := 0;
  v_exam_night_count int := 0;
  v_uncertain_count int := 0;
BEGIN
  IF NOT public.is_admin_aal2() THEN
    RAISE EXCEPTION 'ADMIN_AAL2_REQUIRED';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.chapters WHERE id = p_chapter_id AND course_id = p_course_id
  ) THEN
    RAISE EXCEPTION 'CHAPTER_COURSE_MISMATCH';
  END IF;

  IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) >= 4 THEN
    IF EXISTS (
      SELECT 1 FROM public.admin_audit_logs
      WHERE action = 'bulk_import_json'
        AND metadata->>'idempotency_key' = trim(p_idempotency_key)
    ) THEN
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
      v_item->>'section_type',
      v_item->>'title',
      v_item->>'content_md',
      NULLIF(v_item->>'asset_path', ''),
      v_item->>'source_ref',
      COALESCE((v_item->>'is_uncertain')::boolean, false),
      COALESCE(v_item->>'uncertain_note', ''),
      COALESCE((v_item->>'sort_order')::int, 0),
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
      NULLIF(v_item->>'asset_path', ''),
      COALESCE(v_item->'prompt_payload', '{}'::jsonb),
      COALESCE((v_item->>'is_important')::boolean, false),
      v_item->>'source_ref',
      COALESCE((v_item->>'is_uncertain')::boolean, false),
      COALESCE(v_item->>'uncertain_note', ''),
      'draft',
      v_uid
    )
    RETURNING id INTO v_qid;

    INSERT INTO public.question_keys (question_id, correct_payload, explanation)
    VALUES (
      v_qid,
      v_item->'correct_payload',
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
      NULLIF(v_item->>'front_asset_path', ''),
      v_item->>'back_text',
      NULLIF(v_item->>'back_asset_path', ''),
      COALESCE((v_item->>'is_bidirectional')::boolean, false),
      v_item->>'source_ref',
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
      v_item->>'source_ref',
      COALESCE((v_item->>'is_uncertain')::boolean, false),
      'draft',
      v_uid
    );
    v_exam_night_count := v_exam_night_count + 1;
    IF COALESCE((v_item->>'is_uncertain')::boolean, false) THEN
      v_uncertain_count := v_uncertain_count + 1;
    END IF;
  END LOOP;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    v_uid,
    'bulk_import_json',
    'chapters',
    p_chapter_id,
    jsonb_build_object(
      'course_id', p_course_id,
      'source_document_name', COALESCE(p_payload->>'source_document_name', ''),
      'idempotency_key', NULLIF(trim(COALESCE(p_idempotency_key, '')), ''),
      'sections', v_sections_count,
      'questions', v_questions_count,
      'flashcards', v_flashcards_count,
      'exam_night_items', v_exam_night_count,
      'uncertain_count', v_uncertain_count
    )
  );

  RETURN jsonb_build_object(
    'sections', v_sections_count,
    'questions', v_questions_count,
    'flashcards', v_flashcards_count,
    'exam_night_items', v_exam_night_count,
    'uncertain_count', v_uncertain_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.import_course_bundle_atomic(uuid, uuid, jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.import_course_bundle_atomic(uuid, uuid, jsonb, text) TO authenticated;

-- 7) Atomic professor question insert (prevents orphan prompts + checks chapter belongs to course)
CREATE OR REPLACE FUNCTION public.create_professor_question_atomic(
  p_course_id uuid,
  p_chapter_id uuid,
  p_q_type text,
  p_prompt text,
  p_prompt_payload jsonb,
  p_correct_payload jsonb,
  p_explanation text,
  p_source_ref text,
  p_is_important boolean DEFAULT false,
  p_is_uncertain boolean DEFAULT false
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_qid uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  IF NOT (public.is_professor_of(p_course_id) OR public.is_admin_aal2()) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.chapters WHERE id = p_chapter_id AND course_id = p_course_id
  ) THEN
    RAISE EXCEPTION 'CHAPTER_COURSE_MISMATCH';
  END IF;

  INSERT INTO public.question_prompts (
    course_id, chapter_id, q_type, prompt, prompt_payload,
    is_important, source_ref, is_uncertain, status, created_by
  ) VALUES (
    p_course_id, p_chapter_id, p_q_type, p_prompt, COALESCE(p_prompt_payload, '{}'::jsonb),
    p_is_important, p_source_ref, p_is_uncertain, 'draft', v_uid
  )
  RETURNING id INTO v_qid;

  INSERT INTO public.question_keys (question_id, correct_payload, explanation)
  VALUES (v_qid, p_correct_payload, COALESCE(p_explanation, ''));

  RETURN v_qid;
END;
$$;

REVOKE ALL ON FUNCTION public.create_professor_question_atomic(uuid, uuid, text, text, jsonb, jsonb, text, text, boolean, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_professor_question_atomic(uuid, uuid, text, text, jsonb, jsonb, text, text, boolean, boolean) TO authenticated;

-- 8) Real SM-2 Flashcard review persistence RPC
CREATE OR REPLACE FUNCTION public.upsert_flashcard_review(
  p_flashcard_id uuid,
  p_ease_factor numeric,
  p_interval_days int,
  p_repetitions int,
  p_next_review_at timestamptz
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_course_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED';
  END IF;

  SELECT course_id INTO v_course_id
  FROM public.flashcards
  WHERE id = p_flashcard_id AND status = 'published';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'FLASHCARD_NOT_FOUND';
  END IF;

  IF NOT (public.has_active_enrollment(v_course_id) OR public.is_admin() OR public.is_professor_of(v_course_id)) THEN
    RAISE EXCEPTION 'SUBSCRIPTION_REQUIRED';
  END IF;

  INSERT INTO public.flashcard_reviews (
    user_id, flashcard_id, ease_factor, interval_days, repetitions, next_review_at, updated_at
  ) VALUES (
    v_uid,
    p_flashcard_id,
    GREATEST(1.30, LEAST(5.00, p_ease_factor)),
    GREATEST(1, LEAST(365, p_interval_days)),
    GREATEST(0, p_repetitions),
    p_next_review_at,
    now()
  )
  ON CONFLICT (user_id, flashcard_id) DO UPDATE SET
    ease_factor = EXCLUDED.ease_factor,
    interval_days = EXCLUDED.interval_days,
    repetitions = EXCLUDED.repetitions,
    next_review_at = EXCLUDED.next_review_at,
    updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_flashcard_review(uuid, numeric, int, int, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.upsert_flashcard_review(uuid, numeric, int, int, timestamptz) TO authenticated;

-- 9) Real Shadow Battle benchmark RPC (returns genuine recorded course scores, zero mock data)
CREATE OR REPLACE FUNCTION public.get_shadow_benchmark(p_course_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_count int := 0;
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
    COUNT(*)::int,
    COALESCE(ROUND(AVG(score_percent)::numeric, 1), 0),
    COALESCE(MAX(score_percent), 0)
  INTO v_count, v_avg, v_top
  FROM public.exam_attempts
  WHERE course_id = p_course_id
    AND mode = 'shadow_battle'
    AND status = 'submitted'
    AND score_percent IS NOT NULL;

  RETURN jsonb_build_object(
    'attempt_count', v_count,
    'avg_score_percent', v_avg,
    'top_score_percent', v_top
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_shadow_benchmark(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_shadow_benchmark(uuid) TO authenticated;
