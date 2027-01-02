-- ============================================================
-- Migration 0013: Phase 3 — Protected Course Notes (3 Types)
-- (Migration 0012 is reserved for Cue's PR #5 security guards)
-- Supports: professor_note, student_handwritten, ai_summary
-- Files stay strictly in private Supabase Storage; zero public URLs.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.course_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  note_type text NOT NULL CHECK (note_type IN ('professor_note', 'student_handwritten', 'ai_summary')),
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  storage_path text NOT NULL DEFAULT '',
  page_count int NOT NULL DEFAULT 0 CHECK (page_count >= 0),
  content_markdown text NOT NULL DEFAULT '',
  sort_order int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_course_notes_course_type
  ON public.course_notes(course_id, note_type, status, sort_order);

ALTER TABLE public.course_notes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.course_notes FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.course_notes TO authenticated;

DROP POLICY IF EXISTS "enrolled_read_published_course_notes" ON public.course_notes;
CREATE POLICY "enrolled_read_published_course_notes"
  ON public.course_notes
  FOR SELECT
  TO authenticated
  USING (
    status = 'published'
    AND (
      public.is_admin(auth.uid())
      OR public.has_active_enrollment(auth.uid(), course_id)
      OR EXISTS (
        SELECT 1
        FROM public.professor_courses pc
        WHERE pc.professor_id = auth.uid()
          AND pc.course_id = course_notes.course_id
          AND pc.approval_status = 'approved'
      )
    )
  );

DROP POLICY IF EXISTS "admin_manage_course_notes" ON public.course_notes;
CREATE POLICY "admin_manage_course_notes"
  ON public.course_notes
  FOR ALL
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));
