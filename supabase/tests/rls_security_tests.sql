-- ============================================================
-- Behavioral RLS & Security Verification Suite (Darsyar / دفتر مطالعه)
-- Run with: psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_security_tests.sql
-- Fails with non-zero exit code on ANY security or contract violation.
-- Wrapped in BEGIN ... ROLLBACK so test fixtures leave the DB clean.
-- ============================================================

BEGIN;

-- 0) Structural invariant: EVERY table in public schema MUST have RLS enabled
DO $$
DECLARE
  v_unprotected text;
BEGIN
  SELECT string_agg(tablename, ', ')
  INTO v_unprotected
  FROM pg_tables
  WHERE schemaname = 'public'
    AND rowsecurity = false;

  IF v_unprotected IS NOT NULL THEN
    RAISE EXCEPTION 'SECURITY_FAIL: Tables without RLS enabled: %', v_unprotected;
  END IF;
END $$;

-- 1) Seed isolated test fixtures (users, roles, major/semester/course/chapter/question/key)
DO $$
DECLARE
  v_student_active uuid := '11111111-1111-4111-8111-111111111111';
  v_student_locked uuid := '22222222-2222-4222-8222-222222222222';
  v_admin_uid      uuid := '33333333-3333-4333-8333-333333333333';
  v_major_id       uuid := '44444444-4444-4444-8444-444444444444';
  v_sem_id         uuid := '55555555-5555-4555-8555-555555555555';
  v_course_id      uuid := '66666666-6666-4666-8666-666666666666';
  v_chapter_id     uuid := '77777777-7777-4777-8777-777777777777';
  v_question_id    uuid := '88888888-8888-4888-8888-888888888888';
  v_descriptive_question_id uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  v_professor_uid  uuid := '99999999-9999-4999-8999-999999999999';
BEGIN
  INSERT INTO auth.users (id, email, aud, role, encrypted_password, email_confirmed_at, created_at, updated_at)
  VALUES
    (v_student_active, 'active_rls_test@darsyar.test', 'authenticated', 'authenticated', 'x', now(), now(), now()),
    (v_student_locked, 'locked_rls_test@darsyar.test', 'authenticated', 'authenticated', 'x', now(), now(), now()),
    (v_admin_uid,      'admin_rls_test@darsyar.test',  'authenticated', 'authenticated', 'x', now(), now(), now()),
    (v_professor_uid,  'professor_rls_test@darsyar.test', 'authenticated', 'authenticated', 'x', now(), now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role) VALUES
    (v_student_active, 'student'),
    (v_student_locked, 'student'),
    (v_admin_uid, 'admin')
  ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role;

  INSERT INTO public.profiles (id, full_name, phone, email) VALUES
    (v_student_active, 'دانشجوی فعال تست', '09120000001', 'active_rls_test@darsyar.test'),
    (v_student_locked, 'دانشجوی قفل تست', '09120000002', 'locked_rls_test@darsyar.test'),
    (v_admin_uid,      'مدیر تست',        '09120000003', 'admin_rls_test@darsyar.test'),
    (v_professor_uid,  'استاد تست RLS',   '09120000004', 'professor_rls_test@darsyar.test')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.majors (id, title, slug, status)
  VALUES (v_major_id, 'رشته تست RLS', 'rls-test-major', 'published')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.semesters (id, major_id, term_number, title, status)
  VALUES (v_sem_id, v_major_id, 1, 'ترم ۱ تست', 'published')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.courses (id, semester_id, title, slug, status)
  VALUES (v_course_id, v_sem_id, 'درس تست امنیت', 'rls-test-course', 'published')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.chapters (id, course_id, slug, title, sort_order, status)
  VALUES (v_chapter_id, v_course_id, 'rls-test-chapter', 'فصل ۱ تست', 1, 'published')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.course_enrollments (user_id, course_id, starts_at, expires_at)
  VALUES (v_student_active, v_course_id, now() - interval '1 day', now() + interval '30 days')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.question_prompts (id, course_id, chapter_id, q_type, prompt, prompt_payload, source_ref, status)
  VALUES (
    v_question_id,
    v_course_id,
    v_chapter_id,
    'mcq',
    'سؤال تست امنیت؟',
    '{"options":[{"id":"a","text":"گزینه الف"},{"id":"b","text":"گزینه ب"}]}'::jsonb,
    'جزوه تست، ص ۱',
    'published'
  ), (
    v_descriptive_question_id,
    v_course_id,
    v_chapter_id,
    'descriptive',
    'پاسخ تشریحی تست؟',
    '{}'::jsonb,
    'جزوه تست، ص ۲',
    'published'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.question_keys (question_id, correct_payload, explanation)
  VALUES
    (v_question_id, '{"correct_option_id":"a"}'::jsonb, 'توضیح محرمانه کلید پاسخ'),
    (v_descriptive_question_id, '{"answer":"پاسخ نمونه"}'::jsonb, 'توضیح تشریحی')
  ON CONFLICT (question_id) DO NOTHING;

  INSERT INTO public.professor_invite_codes (code_hash, bound_email, professor_label, expires_at)
  VALUES (
    encode(digest('rls-test-invite', 'sha256'), 'hex'),
    'professor_rls_test@darsyar.test',
    'استاد آزمون',
    now() + interval '1 day'
  );

  -- Ensure negative visibility checks exercise RLS policies, not missing table grants.
  GRANT SELECT ON public.profiles, public.question_prompts, public.question_keys TO anon, authenticated;
  GRANT SELECT ON public.question_practice_attempts, public.professor_courses TO authenticated;
END $$;

-- 2) Behavioral Test A: anon role MUST NOT read profiles, question_keys, or question_prompts
SET LOCAL ROLE anon;
DO $$
DECLARE
  v_cnt int;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM public.question_keys;
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: anon can read question_keys (% rows)', v_cnt;
  END IF;

  SELECT COUNT(*) INTO v_cnt FROM public.profiles;
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: anon can read profiles (% rows)', v_cnt;
  END IF;

  SELECT COUNT(*) INTO v_cnt FROM public.question_prompts WHERE id = '88888888-8888-4888-8888-888888888888';
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: anon can read locked question_prompts';
  END IF;
END $$;
RESET ROLE;

-- 3) Behavioral Test B: unenrolled student MUST NOT read locked question_prompts OR question_keys
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal1"}', true);
DO $$
DECLARE
  v_cnt int;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM public.question_keys;
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: unenrolled student can read question_keys';
  END IF;

  SELECT COUNT(*) INTO v_cnt FROM public.question_prompts WHERE id = '88888888-8888-4888-8888-888888888888';
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: unenrolled student can read locked course question_prompts';
  END IF;
END $$;
RESET ROLE;

-- 4) Behavioral Test C: enrolled student CAN read published question_prompts, CANNOT read question_keys,
--    and explanation MUST be hidden on first wrong attempt!
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal1"}', true);
DO $$
DECLARE
  v_cnt int;
  v_grade jsonb;
  v_blocked boolean;
  v_attempt int;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM public.question_prompts WHERE id = '88888888-8888-4888-8888-888888888888';
  IF v_cnt <> 1 THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: enrolled student should see published question_prompt (got %)', v_cnt;
  END IF;

  SELECT COUNT(*) INTO v_cnt FROM public.question_keys;
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: enrolled student can directly SELECT question_keys!';
  END IF;

  -- Wrong answer on attempt #1 MUST NOT leak explanation
  SELECT public.grade_student_answer('88888888-8888-4888-8888-888888888888', '{"option_id":"b"}'::jsonb) INTO v_grade;
  IF (v_grade->>'is_correct')::boolean IS TRUE THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: wrong answer graded as true';
  END IF;
  IF COALESCE(v_grade->>'explanation', '') <> '' THEN
    RAISE EXCEPTION 'SECURITY_FAIL: explanation leaked on first wrong attempt!';
  END IF;

  -- Empty MCQ and descriptive answers must fail before any attempt is recorded.
  v_blocked := false;
  BEGIN
    PERFORM public.grade_student_answer('88888888-8888-4888-8888-888888888888', '{}'::jsonb);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE '%EMPTY_MCQ_ANSWER%' THEN v_blocked := true; END IF;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: empty MCQ answer was not rejected';
  END IF;

  v_blocked := false;
  BEGIN
    PERFORM public.grade_student_answer('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '{"text":"   "}'::jsonb);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE '%EMPTY_DESCRIPTIVE_ANSWER%' THEN v_blocked := true; END IF;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: empty descriptive answer was not rejected';
  END IF;

  SELECT COUNT(*) INTO v_cnt
  FROM public.question_practice_attempts
  WHERE user_id = '11111111-1111-4111-8111-111111111111'
    AND question_id = '88888888-8888-4888-8888-888888888888';
  IF v_cnt <> 1 THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: empty MCQ answer created an attempt (count=%)', v_cnt;
  END IF;

  SELECT COUNT(*) INTO v_cnt
  FROM public.question_practice_attempts
  WHERE user_id = '11111111-1111-4111-8111-111111111111'
    AND question_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: empty descriptive answer created an attempt (count=%)', v_cnt;
  END IF;

  -- Five real attempts are allowed; the sixth must expose the stable rate-limit code.
  FOR v_attempt IN 1..4 LOOP
    PERFORM public.grade_student_answer(
      '88888888-8888-4888-8888-888888888888', '{"option_id":"b"}'::jsonb
    );
  END LOOP;
  v_blocked := false;
  BEGIN
    PERFORM public.grade_student_answer(
      '88888888-8888-4888-8888-888888888888', '{"option_id":"a"}'::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE '%RATE_LIMIT_EXCEEDED%' THEN v_blocked := true; END IF;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: sixth grading attempt was not rate-limited';
  END IF;
END $$;
RESET ROLE;

-- 5) Behavioral Test D: admin with aal1 MUST be rejected by import_course_bundle_atomic
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated","aal":"aal1"}', true);
DO $$
DECLARE
  v_blocked boolean := false;
BEGIN
  BEGIN
    PERFORM public.import_course_bundle_atomic(
      '66666666-6666-4666-8666-666666666666',
      '77777777-7777-4777-8777-777777777777',
      '{"source_document_name":"test"}'::jsonb,
      'aal1-test-key'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE '%ADMIN_AAL2_REQUIRED%' THEN
      v_blocked := true;
    END IF;
  END;

  IF NOT v_blocked THEN
    RAISE EXCEPTION 'SECURITY_FAIL: admin with aal1 was not blocked by import_course_bundle_atomic!';
  END IF;
END $$;
RESET ROLE;

-- 6) Behavioral Test E: AAL2 admin receives the documented bulk-import count keys.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated","aal":"aal2"}', true);
DO $$
DECLARE
  v_result jsonb;
BEGIN
  v_result := public.import_course_bundle_atomic(
    '66666666-6666-4666-8666-666666666666',
    '77777777-7777-4777-8777-777777777777',
    '{"sections":[],"questions":[],"flashcards":[],"exam_night_items":[]}'::jsonb,
    NULL
  );

  IF v_result->>'ok' IS DISTINCT FROM 'true'
    OR v_result->>'sections_count' IS DISTINCT FROM '0'
    OR v_result->>'questions_count' IS DISTINCT FROM '0'
    OR v_result->>'flashcards_count' IS DISTINCT FROM '0'
    OR v_result->>'exam_night_count' IS DISTINCT FROM '0'
    OR v_result->>'uncertain_count' IS DISTINCT FROM '0' THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: unexpected bulk-import response keys: %', v_result;
  END IF;
END $$;
RESET ROLE;

-- 7) Behavioral Test F: professor course selection creates a pending request in the canonical table.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"99999999-9999-4999-8999-999999999999","role":"authenticated","aal":"aal1"}', true);
DO $$
DECLARE
  v_result jsonb;
BEGIN
  v_result := public.redeem_professor_invite(
    'rls-test-invite', ARRAY['66666666-6666-4666-8666-666666666666']::uuid[]
  );

  IF v_result->>'code' IS DISTINCT FROM 'REDEEMED' THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: invite redemption failed with course selection: %', v_result;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.professor_courses
    WHERE professor_id = '99999999-9999-4999-8999-999999999999'
      AND course_id = '66666666-6666-4666-8666-666666666666'
      AND approval_status = 'pending'
  ) THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: pending course request missing from professor_courses';
  END IF;
END $$;
RESET ROLE;

ROLLBACK;
