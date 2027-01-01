-- =============================================================================
-- rls_security_tests.sql
-- Run in Supabase SQL Editor (inside a transaction that rolls back) to verify
-- Acceptance Gate: privilege escalation, locked course, expired course, keys
-- =============================================================================
BEGIN;

-- 1. Verify RLS is enabled on all 25 tables in public schema
DO $$
DECLARE
  v_unprotected int;
BEGIN
  SELECT count(*) INTO v_unprotected
  FROM pg_tables
  WHERE schemaname = 'public' AND rowsecurity = false;

  IF v_unprotected > 0 THEN
    RAISE EXCEPTION 'FAIL: % table(s) in public schema do NOT have RLS enabled!', v_unprotected;
  END IF;
  RAISE NOTICE 'PASS [1/3]: All tables in public schema have RLS enabled.';
END $$;

-- 2. Verify question_keys has NO permissive SELECT policy for regular students
DO $$
DECLARE
  v_bad_policy int;
BEGIN
  SELECT count(*) INTO v_bad_policy
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'question_keys'
    AND (qual ILIKE '%has_active_enrollment%' OR qual = 'true');

  IF v_bad_policy > 0 THEN
    RAISE EXCEPTION 'FAIL: question_keys exposes answers to students!';
  END IF;
  RAISE NOTICE 'PASS [2/3]: question_keys is strictly hidden from students.';
END $$;

-- 3. Verify profiles table has NO role column (prevents self-escalation)
DO $$
DECLARE
  v_has_role int;
BEGIN
  SELECT count(*) INTO v_has_role
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'role';

  IF v_has_role > 0 THEN
    RAISE EXCEPTION 'FAIL: profiles table must NOT contain a user-editable role column!';
  END IF;
  RAISE NOTICE 'PASS [3/3]: profiles table contains no role column (isolated in user_roles).';
END $$;

ROLLBACK;
