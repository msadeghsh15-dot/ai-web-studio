-- ============================================================
-- Migration 0014: Private Storage Bucket for Protected Course Notes PDFs
-- Bucket: protected-notes (private, max 50 MB, application/pdf only)
-- Path convention: <course_id>/<note_type>/<filename>.pdf
-- ============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'protected-notes',
  'protected-notes',
  false,
  52428800,
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY['application/pdf'];

DROP POLICY IF EXISTS "enrolled_read_protected_notes_files" ON storage.objects;
CREATE POLICY "enrolled_read_protected_notes_files"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'protected-notes'
    AND (
      public.is_admin()
      OR (
        split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        AND (
          public.has_active_enrollment(split_part(name, '/', 1)::uuid)
          OR public.is_professor_of(split_part(name, '/', 1)::uuid)
        )
      )
    )
  );

DROP POLICY IF EXISTS "admin_or_prof_write_protected_notes_files" ON storage.objects;
CREATE POLICY "admin_or_prof_write_protected_notes_files"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'protected-notes'
    AND (
      public.is_admin()
      OR (
        split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        AND public.is_professor_of(split_part(name, '/', 1)::uuid)
      )
    )
  );

DROP POLICY IF EXISTS "admin_or_prof_update_protected_notes_files" ON storage.objects;
CREATE POLICY "admin_or_prof_update_protected_notes_files"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'protected-notes'
    AND (
      public.is_admin()
      OR (
        split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        AND public.is_professor_of(split_part(name, '/', 1)::uuid)
      )
    )
  );

DROP POLICY IF EXISTS "admin_or_prof_delete_protected_notes_files" ON storage.objects;
CREATE POLICY "admin_or_prof_delete_protected_notes_files"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'protected-notes'
    AND (
      public.is_admin()
      OR (
        split_part(name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        AND public.is_professor_of(split_part(name, '/', 1)::uuid)
      )
    )
  );

-- Allow professors of a course to insert/update published course_notes for their own courses
DROP POLICY IF EXISTS "professor_manage_own_course_notes" ON public.course_notes;
CREATE POLICY "professor_manage_own_course_notes"
  ON public.course_notes
  FOR ALL
  TO authenticated
  USING (public.is_professor_of(course_id))
  WITH CHECK (public.is_professor_of(course_id));
