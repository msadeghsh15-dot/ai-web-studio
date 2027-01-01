-- ============================================================
-- Behavioral RLS & Security Verification Suite (Darsyar / دفتر مطالعه)
-- Run with: psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_security_tests.sql
-- Fails with non-zero exit code on ANY security or contract violation.
-- Fixtures, temporary grants, and writes are rolled back at the end.
-- ============================================================

BEGIN;

-- 0) Structural invariant: EVERY table in public schema MUST have RLS enabled.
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

-- 1) Seed isolated test fixtures (users, roles, courses, questions, and invites).
DO $$
DECLARE
  v_student_active uuid := '11111111-1111-4111-8111-111111111111';
  v_student_locked uuid := '22222222-2222-4222-8222-222222222222';
  v_admin_uid uuid := '33333333-3333-4333-8333-333333333333';
  v_professor_uid uuid := 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  v_major_id uuid := '44444444-4444-4444-8444-444444444444';
  v_sem_id uuid := '55555555-5555-4555-8555-555555555555';
  v_course_id uuid := '66666666-6666-4666-8666-666666666666';
  v_second_course_id uuid := '99999999-9999-4999-8999-999999999998';
  v_chapter_id uuid := '77777777-7777-4777-8777-777777777777';
  v_question_id uuid := '88888888-8888-4888-8888-888888888888';
  v_matching_question_id uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  v_ordering_question_id uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
BEGIN
  INSERT INTO auth.users (id, email, aud, role, encrypted_password, email_confirmed_at, created_at, updated_at)
  VALUES
    (v_student_active, 'active_rls_test@darsyar.test', 'authenticated', 'authenticated', 'x', now(), now(), now()),
    (v_student_locked, 'locked_rls_test@darsyar.test', 'authenticated', 'authenticated', 'x', now(), now(), now()),
    (v_admin_uid, 'admin_rls_test@darsyar.test', 'authenticated', 'authenticated', 'x', now(), now(), now()),
    (v_professor_uid, 'professor_rls_test@darsyar.test', 'authenticated', 'authenticated', 'x', now(), now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role) VALUES
    (v_student_active, 'student'),
    (v_student_locked, 'student'),
    (v_admin_uid, 'admin'),
    (v_professor_uid, 'student')
  ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role;

  INSERT INTO public.profiles (id, full_name, phone, email) VALUES
    (v_student_active, 'دانشجوی فعال تست', '09120000001', 'active_rls_test@darsyar.test'),
    (v_student_locked, 'دانشجوی قفل تست', '09120000002', 'locked_rls_test@darsyar.test'),
    (v_admin_uid, 'مدیر تست', '09120000003', 'admin_rls_test@darsyar.test'),
    (v_professor_uid, 'استاد تست RLS', '09120000004', 'professor_rls_test@darsyar.test')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.majors (id, title, slug, status)
  VALUES (v_major_id, 'رشته تست RLS', 'rls-test-major', 'published')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.semesters (id, major_id, term_number, title, status)
  VALUES (v_sem_id, v_major_id, 1, 'ترم ۱ تست', 'published')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.courses (id, semester_id, title, slug, status) VALUES
    (v_course_id, v_sem_id, 'درس تست امنیت', 'rls-test-course', 'published'),
    (v_second_course_id, v_sem_id, 'درس دوم تست امنیت', 'rls-test-course-2', 'published')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.chapters (id, course_id, slug, title, sort_order, status)
  VALUES (v_chapter_id, v_course_id, 'rls-test-chapter', 'فصل ۱ تست', 1, 'published')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.course_enrollments (user_id, course_id, starts_at, expires_at)
  VALUES (v_student_active, v_course_id, now() - interval '1 day', now() + interval '30 days')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.question_prompts (id, course_id, chapter_id, q_type, prompt, prompt_payload, source_ref, status)
  VALUES
    (v_question_id, v_course_id, v_chapter_id, 'mcq', 'سؤال تست امنیت؟',
      '{"options":[{"id":"a","text":"گزینه الف"},{"id":"b","text":"گزینه ب"}]}'::jsonb, 'جزوه تست، ص ۱', 'published'),
    (v_matching_question_id, v_course_id, v_chapter_id, 'matching', 'سؤال تطبیق تست؟',
      '{"left":["l1"],"right":["r1"]}'::jsonb, 'جزوه تست، ص ۲', 'published'),
    (v_ordering_question_id, v_course_id, v_chapter_id, 'ordering', 'سؤال ترتیب تست؟',
      '{"items":["first","second"]}'::jsonb, 'جزوه تست، ص ۳', 'published')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.question_keys (question_id, correct_payload, explanation) VALUES
    (v_question_id, '{"correct_option_id":"a"}'::jsonb, 'توضیح محرمانه کلید پاسخ'),
    (v_matching_question_id, '{"pairs":{"l1":"r1"}}'::jsonb, 'توضیح تطبیق'),
    (v_ordering_question_id, '{"order":["first","second"]}'::jsonb, 'توضیح ترتیب')
  ON CONFLICT (question_id) DO NOTHING;

  INSERT INTO public.professor_invite_codes (code_hash, bound_email, professor_label, expires_at)
  VALUES
    (encode(digest('rls-admin-invite', 'sha256'), 'hex'), 'admin_rls_test@darsyar.test', 'مدیر آزمون', now() + interval '1 day'),
    (encode(digest('rls-professor-invite', 'sha256'), 'hex'), 'professor_rls_test@darsyar.test', 'استاد آزمون', now() + interval '1 day')
  ON CONFLICT (code_hash) DO NOTHING;

  -- A previously rejected request must stay rejected and be reported, not silently re-opened.
  INSERT INTO public.professor_courses (professor_id, course_id, approval_status)
  VALUES (v_professor_uid, v_course_id, 'rejected')
  ON CONFLICT (professor_id, course_id) DO NOTHING;

  -- Temporary SELECT grants make negative reads exercise RLS, not missing table privileges.
  -- They are inside this rollback-only transaction and never survive the test.
  GRANT SELECT ON public.profiles, public.question_prompts, public.question_keys TO anon, authenticated;
  GRANT SELECT ON public.question_practice_attempts, public.professor_courses TO authenticated;
END $$;

-- 2) Behavioral Test A: anon MUST NOT read profiles, question_keys, or course prompts.
SET LOCAL ROLE anon;
DO $$
DECLARE
  v_cnt integer;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM public.question_keys;
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: anon can read question_keys (% rows)', v_cnt;
  END IF;

  SELECT COUNT(*) INTO v_cnt FROM public.profiles;
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: anon can read profiles (% rows)', v_cnt;
  END IF;

  SELECT COUNT(*) INTO v_cnt FROM public.question_prompts
  WHERE id = '88888888-8888-4888-8888-888888888888';
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: anon can read locked question_prompts';
  END IF;
END $$;
RESET ROLE;

-- 3) Behavioral Test B: unenrolled student MUST NOT read locked prompts or answer keys.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal1"}', true);
DO $$
DECLARE
  v_cnt integer;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM public.question_keys;
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: unenrolled student can read question_keys';
  END IF;

  SELECT COUNT(*) INTO v_cnt FROM public.question_prompts
  WHERE id = '88888888-8888-4888-8888-888888888888';
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: unenrolled student can read locked course question_prompts';
  END IF;
END $$;
RESET ROLE;

-- 4) Behavioral Test C: enrolled student can read prompts but not keys; empty answers
-- are rejected before attempts are consumed, and explanations stay hidden on a first miss.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal1"}', true);
DO $$
DECLARE
  v_cnt integer;
  v_grade jsonb;
  v_blocked boolean;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM public.question_prompts
  WHERE id = '88888888-8888-4888-8888-888888888888';
  IF v_cnt <> 1 THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: enrolled student should see the published prompt (got %)', v_cnt;
  END IF;

  SELECT COUNT(*) INTO v_cnt FROM public.question_keys;
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: enrolled student can directly SELECT question_keys';
  END IF;

  v_blocked := false;
  BEGIN
    PERFORM public.grade_student_answer('88888888-8888-4888-8888-888888888888', '{}'::jsonb);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE '%EMPTY_ANSWER%' THEN v_blocked := true; ELSE RAISE; END IF;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: empty MCQ answer was not rejected';
  END IF;

  SELECT public.grade_student_answer('88888888-8888-4888-8888-888888888888', '{"option_id":"b"}'::jsonb)
  INTO v_grade;
  IF (v_grade->>'is_correct')::boolean IS TRUE THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: wrong answer graded as correct';
  END IF;
  IF COALESCE(v_grade->>'explanation', '') <> '' THEN
    RAISE EXCEPTION 'SECURITY_FAIL: explanation leaked on first wrong attempt';
  END IF;
END $$;
RESET ROLE;

-- 5) Behavioral Test D: empty matching/ordering structures are rejected even at the
-- attempt limit, and do not create extra attempt rows.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal1"}', true);
DO $$
DECLARE
  v_blocked boolean;
  v_attempt integer;
  v_cnt integer;
BEGIN
  v_blocked := false;
  BEGIN
    PERFORM public.grade_student_answer(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '{"pairs":{}}'::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE '%EMPTY_ANSWER%' THEN v_blocked := true; ELSE RAISE; END IF;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'CONTRACT_FAIL: empty matching map was not rejected'; END IF;

  FOR v_attempt IN 1..5 LOOP
    PERFORM public.grade_student_answer(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '{"pairs":{"l1":"wrong"}}'::jsonb
    );
  END LOOP;

  v_blocked := false;
  BEGIN
    PERFORM public.grade_student_answer(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '{"pairs":{}}'::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE '%EMPTY_ANSWER%' THEN v_blocked := true; ELSE RAISE; END IF;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'CONTRACT_FAIL: empty matching map returned rate-limit instead of EMPTY_ANSWER'; END IF;

  SELECT COUNT(*) INTO v_cnt FROM public.question_practice_attempts
  WHERE user_id = '11111111-1111-4111-8111-111111111111'
    AND question_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  IF v_cnt <> 5 THEN RAISE EXCEPTION 'CONTRACT_FAIL: empty matching map consumed an attempt (count=%)', v_cnt; END IF;

  v_blocked := false;
  BEGIN
    PERFORM public.grade_student_answer(
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '{"order":[]}'::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE '%EMPTY_ANSWER%' THEN v_blocked := true; ELSE RAISE; END IF;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'CONTRACT_FAIL: empty ordering array was not rejected'; END IF;

  FOR v_attempt IN 1..5 LOOP
    PERFORM public.grade_student_answer(
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '{"order":["second","first"]}'::jsonb
    );
  END LOOP;

  v_blocked := false;
  BEGIN
    PERFORM public.grade_student_answer(
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '{"order":[]}'::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE '%EMPTY_ANSWER%' THEN v_blocked := true; ELSE RAISE; END IF;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'CONTRACT_FAIL: empty ordering array returned rate-limit instead of EMPTY_ANSWER'; END IF;

  SELECT COUNT(*) INTO v_cnt FROM public.question_practice_attempts
  WHERE user_id = '11111111-1111-4111-8111-111111111111'
    AND question_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  IF v_cnt <> 5 THEN RAISE EXCEPTION 'CONTRACT_FAIL: empty ordering array consumed an attempt (count=%)', v_cnt; END IF;
END $$;
RESET ROLE;

-- Additional negative edge cases: non-empty matching and ordering payloads must not be graded correct.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated","aal":"aal1"}', true);
DO $$
DECLARE
  v_grade jsonb;
BEGIN
  v_grade := public.grade_student_answer(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '{"pairs":{"l1":" "}}'::jsonb
  );
  IF (v_grade->>'is_correct')::boolean IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: whitespace-only matching value was accepted';
  END IF;

  v_grade := public.grade_student_answer(
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '{"order":["first","first"]}'::jsonb
  );
  IF (v_grade->>'is_correct')::boolean IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: duplicate ordering identifier was accepted';
  END IF;

  v_grade := public.grade_student_answer(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '{"pairs":{"l1":"r1","unknown":"r1"}}'::jsonb
  );
  IF (v_grade->>'is_correct')::boolean IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: matching map with an unknown key was accepted';
  END IF;
END $$;
RESET ROLE;

-- 6) Behavioral Test E: admin with aal1 MUST be rejected by the AAL2-only import RPC.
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
    IF SQLERRM LIKE '%ADMIN_AAL2_REQUIRED%' THEN v_blocked := true; ELSE RAISE; END IF;
  END;
  IF NOT v_blocked THEN
    RAISE EXCEPTION 'SECURITY_FAIL: admin with aal1 was not blocked by import_course_bundle_atomic';
  END IF;
END $$;
RESET ROLE;

-- 7) Behavioral Test F: import RPC count keys match the client contract.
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

-- 8) Behavioral Test G: admin invite redemption never downgrades the admin role.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated","aal":"aal1"}', true);
DO $$
DECLARE
  v_result jsonb;
BEGIN
  v_result := public.redeem_professor_invite('rls-admin-invite', ARRAY[]::uuid[]);
  IF v_result->>'ok' IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: admin invite redemption failed: %', v_result;
  END IF;
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'SECURITY_FAIL: redeeming a professor invite downgraded the admin role';
  END IF;
  IF v_result->>'message' NOT LIKE '%هنوز درخواستی برای تدریس درس ثبت نشده است%' THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: no-course registration message is not truthful: %', v_result->>'message';
  END IF;
END $$;
RESET ROLE;

-- 9) Behavioral Test H: valid new course request is pending; rejected and missing
-- selections are reported, and the existing rejection is not silently reopened.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","aal":"aal1"}', true);
DO $$
DECLARE
  v_result jsonb;
BEGIN
  v_result := public.redeem_professor_invite(
    'rls-professor-invite',
    ARRAY[
      '66666666-6666-4666-8666-666666666666'::uuid,
      '99999999-9999-4999-8999-999999999998'::uuid,
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'::uuid
    ]
  );

  IF v_result->>'ok' IS DISTINCT FROM 'true'
    OR v_result->>'requested_course_count' IS DISTINCT FROM '3'
    OR v_result->>'new_pending_course_count' IS DISTINCT FROM '1'
    OR v_result->>'existing_rejected_course_count' IS DISTINCT FROM '1'
    OR v_result->>'missing_course_count' IS DISTINCT FROM '1' THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: professor course outcome counts are incorrect: %', v_result;
  END IF;
  IF v_result->>'message' NOT LIKE '%برای بررسی مدیر ثبت شد%'
    OR v_result->>'message' NOT LIKE '%رد شده است%'
    OR v_result->>'message' NOT LIKE '%شناسهٔ درس پیدا نشد%' THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: professor registration message omits pending or ignored course state: %', v_result->>'message';
  END IF;
END $$;
RESET ROLE;

ROLLBACK;
