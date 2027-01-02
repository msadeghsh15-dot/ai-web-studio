-- ============================================================
-- Migration 0016: Professor Activity Audit Trail, Site CMS Texts & Global Announcements
-- 1) public.professor_activity_logs + automatic audit triggers on content tables
-- 2) public.site_settings (editable site texts)
-- 3) public.site_announcements (global site-wide banners)
-- 4) Admin RLS policies for full CRUD on catalog & CMS tables
-- ============================================================

-- 1) Professor Activity Audit Log Table (tamper-proof via triggers)
CREATE TABLE IF NOT EXISTS public.professor_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action_type text NOT NULL CHECK (action_type IN ('insert', 'update', 'delete')),
  target_table text NOT NULL,
  target_id uuid,
  course_id uuid,
  target_title text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prof_activity_actor_created
  ON public.professor_activity_logs (actor_id, created_at DESC);

ALTER TABLE public.professor_activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_read_professor_activity_logs" ON public.professor_activity_logs;
CREATE POLICY "admin_read_professor_activity_logs"
  ON public.professor_activity_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Generic trigger function that logs every INSERT/UPDATE/DELETE by authenticated users
CREATE OR REPLACE FUNCTION public.audit_content_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_action text := lower(TG_OP);
  v_row jsonb;
  v_target_id uuid;
  v_course_id uuid;
  v_title text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  v_row := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
  v_target_id := NULLIF(v_row->>'id', '')::uuid;
  v_course_id := NULLIF(v_row->>'course_id', '')::uuid;
  v_title := COALESCE(
    NULLIF(v_row->>'title', ''),
    LEFT(COALESCE(v_row->>'prompt', v_row->>'front_text', v_row->>'content_md', ''), 90),
    TG_TABLE_NAME
  );

  INSERT INTO public.professor_activity_logs (
    actor_id, action_type, target_table, target_id, course_id, target_title
  )
  VALUES (v_uid, v_action, TG_TABLE_NAME, v_target_id, v_course_id, v_title);

  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Attach audit triggers to all 5 professor/admin content tables
DROP TRIGGER IF EXISTS trg_audit_course_notes ON public.course_notes;
CREATE TRIGGER trg_audit_course_notes
  AFTER INSERT OR UPDATE OR DELETE ON public.course_notes
  FOR EACH ROW EXECUTE FUNCTION public.audit_content_mutation();

DROP TRIGGER IF EXISTS trg_audit_study_sections ON public.study_sections;
CREATE TRIGGER trg_audit_study_sections
  AFTER INSERT OR UPDATE OR DELETE ON public.study_sections
  FOR EACH ROW EXECUTE FUNCTION public.audit_content_mutation();

DROP TRIGGER IF EXISTS trg_audit_question_prompts ON public.question_prompts;
CREATE TRIGGER trg_audit_question_prompts
  AFTER INSERT OR UPDATE OR DELETE ON public.question_prompts
  FOR EACH ROW EXECUTE FUNCTION public.audit_content_mutation();

DROP TRIGGER IF EXISTS trg_audit_flashcards ON public.flashcards;
CREATE TRIGGER trg_audit_flashcards
  AFTER INSERT OR UPDATE OR DELETE ON public.flashcards
  FOR EACH ROW EXECUTE FUNCTION public.audit_content_mutation();

DROP TRIGGER IF EXISTS trg_audit_exam_night_items ON public.exam_night_items;
CREATE TRIGGER trg_audit_exam_night_items
  AFTER INSERT OR UPDATE OR DELETE ON public.exam_night_items
  FOR EACH ROW EXECUTE FUNCTION public.audit_content_mutation();

-- 2) Site Settings (Editable Site Texts)
CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_site_settings" ON public.site_settings;
CREATE POLICY "public_read_site_settings"
  ON public.site_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "admin_manage_site_settings" ON public.site_settings;
CREATE POLICY "admin_manage_site_settings"
  ON public.site_settings
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

INSERT INTO public.site_settings (key, value) VALUES
  ('site_name', 'دفتر مطالعه'),
  ('university_name', 'دانشگاه علوم پزشکی قم'),
  ('hero_title', 'دفتر مطالعه هوشمند دانشجویان علوم پزشکی قم'),
  ('hero_subtitle', 'جزوات مصور محافظت‌شده، مرور و یادگیری فعال و جمع‌بندی شب امتحان در یک پلتفرم یکپارچه.'),
  ('footer_notice', 'پلتفرم اختصاصی آموزش و مطالعه دانشجویان دانشگاه علوم پزشکی قم')
ON CONFLICT (key) DO NOTHING;

-- 3) Global Site Announcements (اعلان همگانی)
CREATE TABLE IF NOT EXISTS public.site_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  variant text NOT NULL DEFAULT 'info' CHECK (variant IN ('info', 'warning', 'success')),
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_active_announcements" ON public.site_announcements;
CREATE POLICY "public_read_active_announcements"
  ON public.site_announcements
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "admin_manage_site_announcements" ON public.site_announcements;
CREATE POLICY "admin_manage_site_announcements"
  ON public.site_announcements
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4) Ensure admins have full write access on catalog & content tables from /admin/site
DROP POLICY IF EXISTS "admin_full_majors" ON public.majors;
CREATE POLICY "admin_full_majors" ON public.majors
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_full_semesters" ON public.semesters;
CREATE POLICY "admin_full_semesters" ON public.semesters
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_full_courses" ON public.courses;
CREATE POLICY "admin_full_courses" ON public.courses
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_full_chapters" ON public.chapters;
CREATE POLICY "admin_full_chapters" ON public.chapters
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_full_study_sections" ON public.study_sections;
CREATE POLICY "admin_full_study_sections" ON public.study_sections
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_full_exam_night_items" ON public.exam_night_items;
CREATE POLICY "admin_full_exam_night_items" ON public.exam_night_items
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_full_course_notes" ON public.course_notes;
CREATE POLICY "admin_full_course_notes" ON public.course_notes
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Explicit table grants
GRANT SELECT ON public.site_settings, public.site_announcements TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_settings, public.site_announcements TO authenticated;
GRANT SELECT ON public.professor_activity_logs TO authenticated;
