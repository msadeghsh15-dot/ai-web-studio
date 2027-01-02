-- ============================================================
-- Migration 0015: Admin Panel Support, Student Activity Duration & Security Controls
-- 1) Add duration_seconds to public.course_access_logs
-- 2) SECURITY DEFINER RPC: public.admin_list_auth_users()
-- 3) SECURITY DEFINER RPC: public.log_student_activity(uuid, int)
-- 4) SECURITY DEFINER RPC: public.admin_force_revoke_session(uuid)
-- 5) Admin RLS policies for enrollment_requests, course_enrollments,
--    course_access_logs, session_audit_logs, active_sessions, professor_courses
-- ============================================================

ALTER TABLE public.course_access_logs
  ADD COLUMN IF NOT EXISTS duration_seconds int NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0);

-- 1) Admin-only RPC to list all auth.users merged with profiles & roles
CREATE OR REPLACE FUNCTION public.admin_list_auth_users()
RETURNS TABLE (
  id uuid,
  email text,
  full_name text,
  phone text,
  role text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  email_confirmed_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin privileges required';
  END IF;

  RETURN QUERY
  SELECT
    u.id,
    COALESCE(p.email, u.email::text, '') AS email,
    COALESCE(p.full_name, u.raw_user_meta_data->>'full_name', split_part(COALESCE(u.email::text, ''), '@', 1)) AS full_name,
    COALESCE(p.phone, '') AS phone,
    COALESCE(r.role, 'student') AS role,
    u.created_at,
    u.last_sign_in_at,
    u.email_confirmed_at
  FROM auth.users u
  LEFT JOIN public.profiles p ON p.id = u.id
  LEFT JOIN public.user_roles r ON r.user_id = u.id
  ORDER BY u.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_auth_users() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_auth_users() TO authenticated;

-- 2) Student activity heartbeat RPC (records study duration & daily visit)
CREATE OR REPLACE FUNCTION public.log_student_activity(
  p_course_id uuid,
  p_seconds int DEFAULT 60
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clamped int := LEAST(GREATEST(COALESCE(p_seconds, 60), 1), 300);
BEGIN
  IF v_uid IS NULL OR p_course_id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.course_access_logs (user_id, course_id, access_date, visit_count, duration_seconds, last_seen_at)
  VALUES (v_uid, p_course_id, (now() AT TIME ZONE 'UTC')::date, 1, v_clamped, now())
  ON CONFLICT (user_id, course_id, access_date) DO UPDATE
    SET visit_count = public.course_access_logs.visit_count + 1,
        duration_seconds = public.course_access_logs.duration_seconds + v_clamped,
        last_seen_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.log_student_activity(uuid, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_student_activity(uuid, int) TO authenticated;

-- 3) Admin force-revoke a student's active session (anti-abuse / account-sharing response)
CREATE OR REPLACE FUNCTION public.admin_force_revoke_session(p_target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin privileges required';
  END IF;

  DELETE FROM public.active_sessions WHERE user_id = p_target_user_id;

  INSERT INTO public.session_audit_logs (user_id, event_type, device_label)
  VALUES (p_target_user_id, 'admin_revoked', 'قطع نشست توسط مدیر سایت');
END;
$$;

REVOKE ALL ON FUNCTION public.admin_force_revoke_session(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_force_revoke_session(uuid) TO authenticated;

-- 4) Ensure admins can manage enrollments, requests, access logs, and professor courses
DROP POLICY IF EXISTS "admin_manage_course_enrollments" ON public.course_enrollments;
CREATE POLICY "admin_manage_course_enrollments"
  ON public.course_enrollments
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_manage_enrollment_requests" ON public.enrollment_requests;
CREATE POLICY "admin_manage_enrollment_requests"
  ON public.enrollment_requests
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_read_course_access_logs" ON public.course_access_logs;
CREATE POLICY "admin_read_course_access_logs"
  ON public.course_access_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "admin_manage_professor_courses" ON public.professor_courses;
CREATE POLICY "admin_manage_professor_courses"
  ON public.professor_courses
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
