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
  v_attempt_id     uuid := '99999999-9999-4999-8999-999999999999';
  v_answer_id      uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  v_flashcard_id   uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  v_request_id     uuid := 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
BEGIN
  INSERT INTO auth.users (id, email, aud, role, encrypted_password, email_confirmed_at, created_at, updated_at)
  VALUES
    (v_student_active, 'active_rls_test@darsyar.test', 'authenticated', 'authenticated', 'x', now(), now(), now()),
    (v_student_locked, 'locked_rls_test@darsyar.test', 'authenticated', 'authenticated', 'x', now(), now(), now()),
    (v_admin_uid,      'admin_rls_test@darsyar.test',  'authenticated', 'authenticated', 'x', now(), now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role) VALUES
    (v_student_active, 'student'),
    (v_student_locked, 'student'),
    (v_admin_uid, 'admin')
  ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role;

  INSERT INTO public.profiles (id, full_name, phone, email) VALUES
    (v_student_active, 'دانشجوی فعال تست', '09120000001', 'active_rls_test@darsyar.test'),
    (v_student_locked, 'دانشجوی قفل تست', '09120000002', 'locked_rls_test@darsyar.test'),
    (v_admin_uid,      'مدیر تست',        '09120000003', 'admin_rls_test@darsyar.test')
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
  VALUES (v_chapter_id, v_course_id, 'rls-test-ch-1', 'فصل ۱ تست', 1, 'published')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.course_enrollments (user_id, course_id, starts_at, expires_at)
  VALUES (v_student_active, v_course_id, now() - interval '1 day', now() + interval '30 days')
  ON CONFLICT (user_id, course_id) DO NOTHING;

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
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.question_keys (question_id, correct_payload, explanation)
  VALUES (v_question_id, '{"correct_option_id":"a"}'::jsonb, 'توضیح محرمانه کلید پاسخ')
  ON CONFLICT (question_id) DO NOTHING;

  INSERT INTO public.exam_attempts (id, user_id, course_id, mode, question_snapshot, status, score_percent)
  VALUES (v_attempt_id, v_student_active, v_course_id, 'chapter', '["88888888-8888-4888-8888-888888888888"]'::jsonb, 'in_progress', NULL)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.exam_answers (id, attempt_id, user_id, question_id, user_answer, is_correct)
  VALUES (v_answer_id, v_attempt_id, v_student_active, v_question_id, '{"option_id":"b"}'::jsonb, false)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_flashcards (id, user_id, course_id, front_text, back_text, submitted_for_official)
  VALUES (v_flashcard_id, v_student_active, v_course_id, 'واژه تست', 'پاسخ تست', false)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.enrollment_requests (id, user_id, course_id, status, student_note)
  VALUES (v_request_id, v_student_active, v_course_id, 'pending', 'درخواست تست')
  ON CONFLICT (id) DO NOTHING;
END $$;

-- 2) Behavioral Test A: anon role MUST NOT read profiles, question_keys, or question_prompts
SET LOCAL ROLE anon;
DO $$
DECLARE
  v_cnt int := 0;
BEGIN
  BEGIN
    SELECT COUNT(*) INTO v_cnt FROM public.question_keys;
  EXCEPTION WHEN insufficient_privilege THEN
    v_cnt := 0;
  END;
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: anon can read question_keys (% rows)', v_cnt;
  END IF;

  BEGIN
    SELECT COUNT(*) INTO v_cnt FROM public.profiles;
  EXCEPTION WHEN insufficient_privilege THEN
    v_cnt := 0;
  END;
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: anon can read profiles (% rows)', v_cnt;
  END IF;

  BEGIN
    SELECT COUNT(*) INTO v_cnt FROM public.question_prompts WHERE id = '88888888-8888-4888-8888-888888888888';
  EXCEPTION WHEN insufficient_privilege THEN
    v_cnt := 0;
  END;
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
  v_cnt int := 0;
BEGIN
  BEGIN
    SELECT COUNT(*) INTO v_cnt FROM public.question_keys;
  EXCEPTION WHEN insufficient_privilege THEN
    v_cnt := 0;
  END;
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
--    empty MCQ answer MUST be rejected with EMPTY_ANSWER, and explanation MUST be hidden on first wrong attempt!
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal1"}', true);
DO $$
DECLARE
  v_cnt int := 0;
  v_grade jsonb;
  v_empty_blocked boolean := false;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM public.question_prompts WHERE id = '88888888-8888-4888-8888-888888888888';
  IF v_cnt <> 1 THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: enrolled student should see published question_prompt (got %)', v_cnt;
  END IF;

  BEGIN
    SELECT COUNT(*) INTO v_cnt FROM public.question_keys;
  EXCEPTION WHEN insufficient_privilege THEN
    v_cnt := 0;
  END;
  IF v_cnt > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: enrolled student can directly SELECT question_keys!';
  END IF;

  -- Empty MCQ answer MUST raise EMPTY_ANSWER without consuming attempts
  BEGIN
    PERFORM public.grade_student_answer('88888888-8888-4888-8888-888888888888', '{}'::jsonb);
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE '%EMPTY_ANSWER%' THEN
      v_empty_blocked := true;
    END IF;
  END;
  IF NOT v_empty_blocked THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: empty MCQ answer was not blocked with EMPTY_ANSWER!';
  END IF;

  -- Wrong answer on attempt #1 MUST NOT leak explanation
  SELECT public.grade_student_answer('88888888-8888-4888-8888-888888888888', '{"option_id":"b"}'::jsonb) INTO v_grade;
  IF (v_grade->>'is_correct')::boolean IS TRUE THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: wrong answer graded as true';
  END IF;
  IF COALESCE(v_grade->>'explanation', '') <> '' THEN
    RAISE EXCEPTION 'SECURITY_FAIL: explanation leaked on first wrong attempt!';
  END IF;
END $$;
RESET ROLE;

-- 5) Structural and behavioral guards: clients cannot write server-owned values
DO $$
DECLARE
  v_probe_allowed boolean := false;
BEGIN
  IF has_table_privilege('authenticated', 'public.exam_attempts', 'INSERT')
     OR has_table_privilege('authenticated', 'public.exam_attempts', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.exam_attempts', 'DELETE')
     OR has_table_privilege('authenticated', 'public.exam_answers', 'INSERT')
     OR has_table_privilege('authenticated', 'public.exam_answers', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.exam_answers', 'DELETE')
     OR has_table_privilege('authenticated', 'public.user_flashcards', 'INSERT')
     OR has_table_privilege('authenticated', 'public.user_flashcards', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.user_flashcards', 'DELETE')
     OR has_table_privilege('authenticated', 'public.admin_audit_logs', 'INSERT') THEN
    RAISE EXCEPTION 'SECURITY_FAIL: authenticated retains direct write privileges on server-owned tables';
  END IF;

  IF NOT has_table_privilege('authenticated', 'public.exam_attempts', 'SELECT')
     OR NOT has_table_privilege('authenticated', 'public.exam_answers', 'SELECT')
     OR NOT has_table_privilege('authenticated', 'public.user_flashcards', 'SELECT') THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: authenticated lost read access needed by study flows';
  END IF;

  IF has_table_privilege('authenticated', 'public.enrollment_requests', 'INSERT')
     OR has_table_privilege('authenticated', 'public.enrollment_requests', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.enrollment_requests', 'DELETE')
     OR has_column_privilege('authenticated', 'public.enrollment_requests', 'status', 'INSERT')
     OR has_column_privilege('authenticated', 'public.enrollment_requests', 'user_id', 'UPDATE')
     OR has_column_privilege('authenticated', 'public.enrollment_requests', 'course_id', 'UPDATE') THEN
    RAISE EXCEPTION 'SECURITY_FAIL: enrollment request grants permit caller-controlled status or identity changes';
  END IF;
  IF NOT has_column_privilege('authenticated', 'public.enrollment_requests', 'user_id', 'INSERT')
     OR NOT has_column_privilege('authenticated', 'public.enrollment_requests', 'course_id', 'INSERT')
     OR NOT has_column_privilege('authenticated', 'public.enrollment_requests', 'student_note', 'INSERT')
     OR NOT has_column_privilege('authenticated', 'public.enrollment_requests', 'status', 'UPDATE') THEN
    RAISE EXCEPTION 'CONTRACT_FAIL: the allowed enrollment request insert/admin status update path is missing';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND has_function_privilege('anon', p.oid, 'EXECUTE')
  ) THEN
    RAISE EXCEPTION 'SECURITY_FAIL: anon can execute a public-schema function';
  END IF;
  IF has_function_privilege('anon', 'public.grade_student_answer(uuid,jsonb)', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.grade_student_answer(uuid,jsonb)', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.create_user_flashcard(uuid,text,text,boolean)', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.register_active_session(text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'SECURITY_FAIL: public/anon RPC ACL is too broad or an authenticated app RPC was removed';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_default_acl d
    CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
    WHERE d.defaclrole = (SELECT oid FROM pg_roles WHERE rolname = current_user)
      AND (d.defaclnamespace = 0 OR d.defaclnamespace = 'public'::regnamespace)
      AND d.defaclobjtype = 'f'
      AND acl.grantee = 0
      AND acl.privilege_type = 'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'SECURITY_FAIL: current role default ACL grants PUBLIC EXECUTE on future public functions';
  END IF;

  EXECUTE 'CREATE FUNCTION public.__migration_0011_default_acl_probe() RETURNS integer LANGUAGE sql AS ''SELECT 1''';
  v_probe_allowed := has_function_privilege('anon', 'public.__migration_0011_default_acl_probe()', 'EXECUTE');
  EXECUTE 'DROP FUNCTION public.__migration_0011_default_acl_probe()';
  IF v_probe_allowed THEN
    RAISE EXCEPTION 'SECURITY_FAIL: a newly-created public function inherits anon/PUBLIC EXECUTE';
  END IF;
END $$;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal1"}', true);
DO $$
DECLARE
  v_blocked boolean := false;
  v_rows int := 0;
  v_status text;
BEGIN
  BEGIN
    INSERT INTO public.exam_attempts (user_id, course_id, mode, question_snapshot, status, score_percent)
    VALUES ('11111111-1111-4111-8111-111111111111', '66666666-6666-4666-8666-666666666666', 'chapter', '[]'::jsonb, 'submitted', 100);
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'SECURITY_FAIL: student directly inserted a scored exam attempt'; END IF;

  v_blocked := false;
  BEGIN
    UPDATE public.exam_attempts SET score_percent = 100, status = 'submitted'
    WHERE id = '99999999-9999-4999-8999-999999999999';
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'SECURITY_FAIL: student directly changed an exam score'; END IF;

  v_blocked := false;
  BEGIN
    INSERT INTO public.exam_answers (attempt_id, user_id, question_id, user_answer, is_correct)
    VALUES ('99999999-9999-4999-8999-999999999999', '11111111-1111-4111-8111-111111111111', '88888888-8888-4888-8888-888888888888', '{"option_id":"a"}'::jsonb, true);
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'SECURITY_FAIL: student directly inserted a server-graded answer'; END IF;

  v_blocked := false;
  BEGIN
    UPDATE public.exam_answers SET is_correct = true
    WHERE id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'SECURITY_FAIL: student directly changed answer correctness'; END IF;

  v_blocked := false;
  BEGIN
    INSERT INTO public.user_flashcards (user_id, course_id, front_text, back_text, submitted_for_official)
    VALUES ('11111111-1111-4111-8111-111111111111', '66666666-6666-4666-8666-666666666666', 'front', 'back', true);
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'SECURITY_FAIL: student directly inserted a protected user flashcard'; END IF;

  v_blocked := false;
  BEGIN
    UPDATE public.user_flashcards SET submitted_for_official = true
    WHERE id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'SECURITY_FAIL: student directly changed a protected flashcard flag'; END IF;

  v_blocked := false;
  BEGIN
    INSERT INTO public.enrollment_requests (user_id, course_id, status, student_note)
    VALUES ('11111111-1111-4111-8111-111111111111', '66666666-6666-4666-8666-666666666666', 'approved', 'client status injection');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'SECURITY_FAIL: student supplied approved enrollment status on insert'; END IF;

  INSERT INTO public.enrollment_requests (user_id, course_id, student_note)
  VALUES ('11111111-1111-4111-8111-111111111111', '66666666-6666-4666-8666-666666666666', 'pending insert path')
  RETURNING status INTO v_status;
  IF v_status <> 'pending' THEN RAISE EXCEPTION 'SECURITY_FAIL: student-created enrollment request is not pending'; END IF;

  UPDATE public.enrollment_requests SET status = 'approved'
  WHERE id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'SECURITY_FAIL: student changed own enrollment request status'; END IF;

  v_blocked := false;
  BEGIN
    INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id)
    VALUES ('11111111-1111-4111-8111-111111111111', 'direct-test', 'exam_attempts', '99999999-9999-4999-8999-999999999999');
  EXCEPTION WHEN insufficient_privilege THEN
    v_blocked := true;
  END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'SECURITY_FAIL: student directly inserted an admin audit record'; END IF;
END $$;
RESET ROLE;

-- 6) AAL2 administrator retains the narrow status update used by the admin action
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated","aal":"aal2"}', true);
DO $$
DECLARE
  v_rows int := 0;
BEGIN
  UPDATE public.enrollment_requests SET status = 'approved'
  WHERE id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'CONTRACT_FAIL: AAL2 admin could not update enrollment request status'; END IF;
END $$;
RESET ROLE;

-- 7) Behavioral Test D: admin with aal1 MUST be rejected by import_course_bundle_atomic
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

ROLLBACK;
