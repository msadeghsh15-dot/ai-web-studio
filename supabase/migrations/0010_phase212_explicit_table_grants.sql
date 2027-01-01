-- ============================================================
-- Migration 0010: Explicit Least-Privilege Table GRANTs
-- Fixes PostgreSQL 15/17 Supabase projects where default PUBLIC/anon/authenticated
-- table privileges are not auto-granted on tables created in SQL Editor (42501).
-- All row-level access remains strictly enforced by RLS policies on every table.
-- ============================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- 1) Public catalog tables: anon gets READ-ONLY (RLS filters to status = 'published')
REVOKE ALL ON public.majors, public.semesters, public.courses, public.chapters FROM anon;
GRANT SELECT ON public.majors, public.semesters, public.courses, public.chapters TO anon;

-- 2) Non-public tables: anon gets ZERO privileges
REVOKE ALL ON
  public.user_roles,
  public.profiles,
  public.active_sessions,
  public.session_audit_logs,
  public.study_sections,
  public.professor_invite_codes,
  public.professor_courses,
  public.course_enrollments,
  public.enrollment_requests,
  public.course_access_logs,
  public.question_prompts,
  public.question_keys,
  public.flashcards,
  public.user_flashcards,
  public.exam_night_items,
  public.user_notes,
  public.flashcard_reviews,
  public.exam_attempts,
  public.exam_answers,
  public.reminders,
  public.admin_audit_logs,
  public.question_practice_attempts,
  public.idempotency_keys,
  public.shadow_battle_sessions
FROM anon;

-- 3) Authenticated role: table-level privileges matching RLS policies
-- (RLS enforces strict per-user, enrolled-only, professor-only, or admin-only access)
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.majors,
  public.semesters,
  public.courses,
  public.chapters,
  public.study_sections,
  public.question_prompts,
  public.question_keys,
  public.flashcards,
  public.exam_night_items,
  public.professor_invite_codes,
  public.professor_courses,
  public.course_enrollments,
  public.enrollment_requests,
  public.user_notes,
  public.user_flashcards,
  public.flashcard_reviews,
  public.exam_attempts,
  public.exam_answers,
  public.reminders
TO authenticated;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;

GRANT SELECT ON
  public.user_roles,
  public.active_sessions,
  public.course_access_logs,
  public.question_practice_attempts,
  public.shadow_battle_sessions,
  public.admin_audit_logs
TO authenticated;

-- Admin audit logs allow admin inserts (enforced by RLS)
GRANT INSERT ON public.admin_audit_logs TO authenticated;

-- Internal RPC-managed tables remain locked from direct client writes
REVOKE INSERT, UPDATE, DELETE ON
  public.user_roles,
  public.active_sessions,
  public.session_audit_logs,
  public.idempotency_keys,
  public.question_practice_attempts,
  public.shadow_battle_sessions
FROM authenticated;
