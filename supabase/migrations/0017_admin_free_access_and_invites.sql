-- ============================================================
-- Migration 0017: Admin Free Full Access & Professor Invite Codes RLS
-- 1) Make public.has_active_enrollment(p_course_id) always TRUE for admins
--    so admin accounts never need a paid subscription anywhere in the platform.
-- 2) Allow admins (public.is_admin()) to manage public.professor_invite_codes
--    directly from the Admin Panel (/admin/professors).
-- ============================================================

CREATE OR REPLACE FUNCTION public.has_active_enrollment(p_course_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.course_enrollments e
      WHERE e.user_id = (select auth.uid())
        AND e.course_id = p_course_id
        AND e.revoked_at IS NULL
        AND e.starts_at <= now()
        AND now() < e.expires_at
    );
$$;

DROP POLICY IF EXISTS "admin_only_invites" ON public.professor_invite_codes;
CREATE POLICY "admin_only_invites" ON public.professor_invite_codes
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.professor_invite_codes TO authenticated;
