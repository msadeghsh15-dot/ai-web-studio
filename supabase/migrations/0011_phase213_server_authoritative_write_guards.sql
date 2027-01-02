-- ============================================================
-- Migration 0011: server-authoritative writes and explicit function ACLs
--
-- Students must not write exam scores/correctness or protected flashcard
-- flags directly through PostgREST. These records are written by the existing
-- authenticated RPCs, which perform server-side validation.
-- Enrollment requests are owner-insertable only as pending; only an AAL2
-- administrator may change their status.
-- ============================================================

-- Replace broad table-level grants with read-only access for client-facing
-- records whose writes are handled by SECURITY DEFINER RPCs.
REVOKE ALL PRIVILEGES ON TABLE
  public.user_flashcards,
  public.exam_attempts,
  public.exam_answers,
  public.admin_audit_logs
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
  public.user_flashcards,
  public.exam_attempts,
  public.exam_answers,
  public.admin_audit_logs
TO authenticated;

-- Keep request creation available, but do not let a caller supply status,
-- ids, or timestamps. Updates are limited to status and guarded by RLS below.
REVOKE ALL PRIVILEGES ON TABLE public.enrollment_requests
FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.enrollment_requests TO authenticated;
GRANT INSERT (user_id, course_id, student_note)
  ON TABLE public.enrollment_requests TO authenticated;
GRANT UPDATE (status)
  ON TABLE public.enrollment_requests TO authenticated;

-- Narrow RLS policies as a defense-in-depth layer, not just a GRANT change.
DROP POLICY IF EXISTS "own_user_flashcards" ON public.user_flashcards;
DROP POLICY IF EXISTS "own_user_flashcards_read" ON public.user_flashcards;
CREATE POLICY "own_user_flashcards_read"
  ON public.user_flashcards
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "own_exam_attempts" ON public.exam_attempts;
DROP POLICY IF EXISTS "own_exam_attempts_read" ON public.exam_attempts;
CREATE POLICY "own_exam_attempts_read"
  ON public.exam_attempts
  FOR SELECT TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR public.is_admin()
    OR public.is_professor_of(course_id)
  );

DROP POLICY IF EXISTS "own_exam_answers" ON public.exam_answers;
DROP POLICY IF EXISTS "own_exam_answers_read" ON public.exam_answers;
CREATE POLICY "own_exam_answers_read"
  ON public.exam_answers
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "own_enrollment_requests" ON public.enrollment_requests;
DROP POLICY IF EXISTS "enrollment_requests_owner_or_admin_read" ON public.enrollment_requests;
DROP POLICY IF EXISTS "enrollment_requests_insert_pending" ON public.enrollment_requests;
DROP POLICY IF EXISTS "enrollment_requests_admin_status_update" ON public.enrollment_requests;
CREATE POLICY "enrollment_requests_owner_or_admin_read"
  ON public.enrollment_requests
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin());
CREATE POLICY "enrollment_requests_insert_pending"
  ON public.enrollment_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    status = 'pending'
    AND ((select auth.uid()) = user_id OR public.is_admin_aal2())
  );
CREATE POLICY "enrollment_requests_admin_status_update"
  ON public.enrollment_requests
  FOR UPDATE TO authenticated
  USING (public.is_admin_aal2())
  WITH CHECK (public.is_admin_aal2());

-- Remove implicit PUBLIC/anon RPC execution from existing and future public
-- functions. Re-grant only the helpers and RPCs used by authenticated app flows.
-- Function EXECUTE is granted globally by default; a schema-only REVOKE cannot remove it.
ALTER DEFAULT PRIVILEGES
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon;
REVOKE ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin_aal2() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_active_enrollment(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_professor_of(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.register_active_session(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.grade_student_answer(uuid, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_course_visit(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_active_session(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_active_session() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_professor_monthly_report(uuid, integer, integer, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.import_course_bundle_atomic(uuid, uuid, jsonb, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_professor_question_atomic(uuid, uuid, text, text, jsonb, jsonb, text, text, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_flashcard_review(uuid, numeric, integer, integer, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_shadow_benchmark(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_user_note(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_user_flashcard(uuid, text, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_shadow_battle_session(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.finish_shadow_battle_session(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_professor_invite(text, uuid[]) TO authenticated;
