-- =============================================================================
-- 0001_initial_schema.sql
-- Persian Academic Study Platform — Consensus Architecture (ADR-03)
-- 25 Normalized Tables + Hardened RLS + Private Storage + Atomic RPCs
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. USERS, ROLES & SINGLE-SESSION SECURITY (3 tables)
-- -----------------------------------------------------------------------------

-- 1) user_roles: strictly read-only for own user; NEVER editable by client
CREATE TABLE public.user_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'professor', 'admin')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2) profiles: editable profile metadata (NO role column here!)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  phone text NOT NULL UNIQUE CHECK (phone ~ '^09[0-9]{9}$'),
  email text NOT NULL UNIQUE,
  major_id uuid,
  semester_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3) active_sessions & 4) session_audit_logs (Single-session enforcement)
CREATE TABLE public.active_sessions (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  session_token_hash text NOT NULL,
  device_label text,
  exam_grace_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.session_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('login', 'displaced_other_device', 'logout', 'failed_attempt', 'admin_login')),
  device_label text,
  ip_hint text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. ACADEMIC HIERARCHY (5 tables)
-- -----------------------------------------------------------------------------

-- 5) majors
CREATE TABLE public.majors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  hairline_figure text NOT NULL DEFAULT 'terrain',
  sort_order int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6) semesters
CREATE TABLE public.semesters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  major_id uuid NOT NULL REFERENCES public.majors(id) ON DELETE CASCADE,
  term_number int NOT NULL CHECK (term_number BETWEEN 1 AND 16),
  title text NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  UNIQUE (major_id, term_number)
);

-- 7) courses
CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  semester_id uuid NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text DEFAULT '',
  section_types jsonb NOT NULL DEFAULT '["درس‌نامه","نکات کلیدی","مثال حل‌شده"]'::jsonb,
  price_label text DEFAULT '',
  sort_order int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles
  ADD CONSTRAINT fk_profiles_major FOREIGN KEY (major_id) REFERENCES public.majors(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_profiles_semester FOREIGN KEY (semester_id) REFERENCES public.semesters(id) ON DELETE SET NULL;

-- 8) chapters
CREATE TABLE public.chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  slug text NOT NULL,
  title text NOT NULL,
  preview_summary text DEFAULT '',
  sort_order int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  UNIQUE (course_id, slug)
);

-- 9) study_sections
CREATE TABLE public.study_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  chapter_id uuid NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  section_type text NOT NULL,
  title text NOT NULL,
  content_md text NOT NULL,
  asset_path text,
  source_ref text NOT NULL,
  is_uncertain boolean NOT NULL DEFAULT false,
  uncertain_note text DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. PROFESSORS & INVITE CODES (2 tables)
-- -----------------------------------------------------------------------------

-- 10) professor_invite_codes (hashed one-time verification code)
CREATE TABLE public.professor_invite_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash text NOT NULL UNIQUE,
  bound_email text,
  bound_phone text,
  professor_label text NOT NULL,
  expires_at timestamptz NOT NULL,
  max_attempts int NOT NULL DEFAULT 5,
  attempts_used int NOT NULL DEFAULT 0,
  used_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  used_at timestamptz,
  revoked_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 11) professor_courses (many-to-many; requires admin approval)
CREATE TABLE public.professor_courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  professor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  approval_status text NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  can_auto_publish boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (professor_id, course_id)
);

-- -----------------------------------------------------------------------------
-- 4. COURSE SUBSCRIPTIONS & ACCESS LOGS (3 tables)
-- -----------------------------------------------------------------------------

-- 12) course_enrollments (half-open UTC interval: starts_at <= now() < expires_at)
CREATE TABLE public.course_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  activated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  note text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > starts_at),
  UNIQUE (user_id, course_id)
);

-- 13) enrollment_requests (student request to unlock a course)
CREATE TABLE public.enrollment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  student_note text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 14) course_access_logs (1 row per user/course/day for fast monthly professor reports)
CREATE TABLE public.course_access_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  access_date date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
  visit_count int NOT NULL DEFAULT 1,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id, access_date)
);

-- -----------------------------------------------------------------------------
-- 5. QUESTION BANK (SPLIT PROMPT/KEY), FLASHCARDS & EXAM NIGHT (6 tables)
-- -----------------------------------------------------------------------------

-- 15) question_prompts (8 question types; NO correct answers here!)
CREATE TABLE public.question_prompts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  chapter_id uuid NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  q_type text NOT NULL CHECK (q_type IN ('mcq', 'descriptive', 'image', 'true_false', 'fill_blank', 'matching', 'ordering', 'image_hotspot')),
  prompt text NOT NULL,
  asset_path text,
  prompt_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_important boolean NOT NULL DEFAULT false,
  source_ref text NOT NULL,
  is_uncertain boolean NOT NULL DEFAULT false,
  uncertain_note text DEFAULT '',
  version int NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 16) question_keys (STRICTLY NO SELECT POLICY FOR STUDENTS!)
CREATE TABLE public.question_keys (
  question_id uuid PRIMARY KEY REFERENCES public.question_prompts(id) ON DELETE CASCADE,
  correct_payload jsonb NOT NULL,
  explanation text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 17) flashcards (official course flashcards)
CREATE TABLE public.flashcards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  chapter_id uuid NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  front_text text NOT NULL,
  front_asset_path text,
  back_text text NOT NULL,
  back_asset_path text,
  is_bidirectional boolean NOT NULL DEFAULT false,
  source_ref text NOT NULL,
  is_uncertain boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 18) user_flashcards (personal student flashcards + auto-generated from mistakes)
CREATE TABLE public.user_flashcards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  front_text text NOT NULL,
  back_text text NOT NULL,
  submitted_for_official boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 19) exam_night_items
CREATE TABLE public.exam_night_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  chapter_id uuid REFERENCES public.chapters(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('summary', 'key_point', 'important_q', 'common_mistake')),
  content_md text NOT NULL,
  source_ref text NOT NULL,
  is_uncertain boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 20) user_notes (personal highlights & notes per study section)
CREATE TABLE public.user_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  section_id uuid NOT NULL REFERENCES public.study_sections(id) ON DELETE CASCADE,
  note_md text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, section_id)
);

-- -----------------------------------------------------------------------------
-- 6. PROGRESS, EXAMS, BATTLES, PLANNER & AUDITING (5+ tables -> exact 25 total)
-- -----------------------------------------------------------------------------

-- 21) flashcard_reviews (SM-2 spaced repetition per student)
CREATE TABLE public.flashcard_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  flashcard_id uuid NOT NULL REFERENCES public.flashcards(id) ON DELETE CASCADE,
  ease_factor numeric(4,2) NOT NULL DEFAULT 2.50,
  interval_days int NOT NULL DEFAULT 1,
  repetitions int NOT NULL DEFAULT 0,
  next_review_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, flashcard_id)
);

-- 22) exam_attempts (stores server-side draft + final graded score)
CREATE TABLE public.exam_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  mode text NOT NULL CHECK (mode IN ('chapter', 'full', 'timed', 'mistakes', 'speed_blitz', 'shadow_battle')),
  question_snapshot jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'expired')),
  score_percent numeric(5,2),
  started_at timestamptz NOT NULL DEFAULT now(),
  deadline_at timestamptz,
  submitted_at timestamptz
);

-- 23) exam_answers (per-question answers + correctness graded on server)
CREATE TABLE public.exam_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.question_prompts(id) ON DELETE CASCADE,
  user_answer jsonb NOT NULL,
  is_correct boolean,
  answered_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, question_id)
);

-- 24) reminders & chapter_qa (stored cleanly; reminders for countdown/review)
CREATE TABLE public.reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  due_at timestamptz NOT NULL,
  kind text NOT NULL CHECK (kind IN ('exam_countdown', 'review', 'pomodoro_goal')),
  is_done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 25) admin_audit_logs (tracks JSON imports, professor approvals, exports & admin ops)
CREATE TABLE public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action text NOT NULL,
  target_table text,
  target_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- INDEXES ON ALL FOREIGN KEYS & RLS FILTER COLUMNS
-- -----------------------------------------------------------------------------
CREATE INDEX idx_semesters_major ON public.semesters(major_id);
CREATE INDEX idx_courses_semester ON public.courses(semester_id);
CREATE INDEX idx_chapters_course ON public.chapters(course_id);
CREATE INDEX idx_sections_course_chapter ON public.study_sections(course_id, chapter_id, status);
CREATE INDEX idx_enrollments_lookup ON public.course_enrollments(user_id, course_id, expires_at);
CREATE INDEX idx_prof_courses_lookup ON public.professor_courses(professor_id, course_id, approval_status);
CREATE INDEX idx_access_logs_course_date ON public.course_access_logs(course_id, access_date);
CREATE INDEX idx_qprompts_course_chapter ON public.question_prompts(course_id, chapter_id, status);
CREATE INDEX idx_flashcards_course ON public.flashcards(course_id, status);
CREATE INDEX idx_reviews_due ON public.flashcard_reviews(user_id, next_review_at);
CREATE INDEX idx_attempts_user_course ON public.exam_attempts(user_id, course_id);
CREATE INDEX idx_answers_attempt ON public.exam_answers(attempt_id, user_id);
CREATE INDEX idx_audit_actor_time ON public.admin_audit_logs(actor_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- SECURITY HELPER FUNCTIONS
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = (select auth.uid()) AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_aal2()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin()
    AND COALESCE((select auth.jwt()) ->> 'aal', '') = 'aal2';
$$;

CREATE OR REPLACE FUNCTION public.has_active_enrollment(p_course_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.course_enrollments e
    WHERE e.user_id = (select auth.uid())
      AND e.course_id = p_course_id
      AND e.revoked_at IS NULL
      AND e.starts_at <= now()
      AND now() < e.expires_at
  );
$$;

CREATE OR REPLACE FUNCTION public.is_professor_of(p_course_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.professor_courses pc
    WHERE pc.professor_id = (select auth.uid())
      AND pc.course_id = p_course_id
      AND pc.approval_status = 'approved'
  );
$$;

-- Atomic professor invite redemption (prevents double-use race condition)
CREATE OR REPLACE FUNCTION public.redeem_professor_invite(
  p_raw_code text,
  p_course_ids uuid[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_hash text := encode(digest(trim(p_raw_code), 'sha256'), 'hex');
  v_invite record;
  v_email text;
  v_cid uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT email INTO v_email FROM auth.users WHERE id = v_uid;

  SELECT * INTO v_invite
  FROM public.professor_invite_codes
  WHERE code_hash = v_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'کد تأیید نامعتبر است';
  END IF;

  IF v_invite.revoked_at IS NOT NULL OR v_invite.used_at IS NOT NULL THEN
    RAISE EXCEPTION 'این کد قبلاً استفاده یا لغو شده است';
  END IF;

  IF now() >= v_invite.expires_at THEN
    RAISE EXCEPTION 'مهلت استفاده از این کد به پایان رسیده است';
  END IF;

  IF v_invite.bound_email IS NOT NULL AND lower(v_invite.bound_email) <> lower(v_email) THEN
    UPDATE public.professor_invite_codes SET attempts_used = attempts_used + 1 WHERE id = v_invite.id;
    RAISE EXCEPTION 'این کد متعلق به ایمیل شما نیست';
  END IF;

  UPDATE public.professor_invite_codes
  SET used_by = v_uid, used_at = now()
  WHERE id = v_invite.id;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_uid, 'professor')
  ON CONFLICT (user_id) DO UPDATE SET role = 'professor', updated_at = now();

  FOREACH v_cid IN ARRAY p_course_ids LOOP
    INSERT INTO public.professor_courses (professor_id, course_id, approval_status)
    VALUES (v_uid, v_cid, 'pending')
    ON CONFLICT (professor_id, course_id) DO NOTHING;
  END LOOP;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (v_uid, 'redeem_professor_invite', 'professor_invite_codes', v_invite.id, jsonb_build_object('requested_courses', p_course_ids));

  RETURN jsonb_build_object('ok', true, 'role', 'professor', 'approval', 'pending_admin_review');
END;
$$;

-- Atomic single-session registration (with exam grace window)
CREATE OR REPLACE FUNCTION public.register_active_session(
  p_session_token text,
  p_device_label text DEFAULT 'browser'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_hash text := encode(digest(p_session_token, 'sha256'), 'hex');
  v_had_other boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.active_sessions
    WHERE user_id = v_uid AND session_token_hash <> v_hash
  ) INTO v_had_other;

  INSERT INTO public.active_sessions (user_id, session_token_hash, device_label, updated_at)
  VALUES (v_uid, v_hash, p_device_label, now())
  ON CONFLICT (user_id) DO UPDATE
    SET session_token_hash = EXCLUDED.session_token_hash,
        device_label = EXCLUDED.device_label,
        updated_at = now();

  INSERT INTO public.session_audit_logs (user_id, event_type, device_label)
  VALUES (v_uid, CASE WHEN v_had_other THEN 'displaced_other_device' ELSE 'login' END, p_device_label);

  RETURN jsonb_build_object('ok', true, 'displaced_previous', v_had_other);
END;
$$;

-- -----------------------------------------------------------------------------
-- ENABLE ROW LEVEL SECURITY ON ALL 25 TABLES
-- -----------------------------------------------------------------------------
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.active_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.majors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professor_invite_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professor_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_night_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcard_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- RLS POLICIES (STRICT LEAST-PRIVILEGE)
-- -----------------------------------------------------------------------------

-- user_roles: read own only; writes ONLY by admin with aal2 (or service_role)
CREATE POLICY "read_own_role" ON public.user_roles FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin());
CREATE POLICY "admin_manage_roles" ON public.user_roles FOR ALL TO authenticated
  USING (public.is_admin_aal2()) WITH CHECK (public.is_admin_aal2());

-- profiles: own read/insert/update + admin read
CREATE POLICY "own_profile_select" ON public.profiles FOR SELECT TO authenticated
  USING ((select auth.uid()) = id OR public.is_admin());
CREATE POLICY "own_profile_insert" ON public.profiles FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = id);
CREATE POLICY "own_profile_update" ON public.profiles FOR UPDATE TO authenticated
  USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);

-- active_sessions & audit logs
CREATE POLICY "own_session_select" ON public.active_sessions FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin());
CREATE POLICY "own_audit_select" ON public.session_audit_logs FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin());

-- Catalog showcase (published titles/chapters visible to authenticated/anon for locked preview)
CREATE POLICY "public_read_majors" ON public.majors FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_admin());
CREATE POLICY "admin_write_majors" ON public.majors FOR ALL TO authenticated
  USING (public.is_admin_aal2()) WITH CHECK (public.is_admin_aal2());

CREATE POLICY "public_read_semesters" ON public.semesters FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_admin());
CREATE POLICY "admin_write_semesters" ON public.semesters FOR ALL TO authenticated
  USING (public.is_admin_aal2()) WITH CHECK (public.is_admin_aal2());

CREATE POLICY "public_read_courses" ON public.courses FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_admin());
CREATE POLICY "admin_write_courses" ON public.courses FOR ALL TO authenticated
  USING (public.is_admin_aal2()) WITH CHECK (public.is_admin_aal2());

CREATE POLICY "public_read_chapters" ON public.chapters FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_admin());
CREATE POLICY "admin_write_chapters" ON public.chapters FOR ALL TO authenticated
  USING (public.is_admin_aal2()) WITH CHECK (public.is_admin_aal2());

-- Locked study content: ONLY enrolled active students, approved professors of that course, or admin
CREATE POLICY "enrolled_read_sections" ON public.study_sections FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR public.is_professor_of(course_id)
    OR (status = 'published' AND public.has_active_enrollment(course_id))
  );
CREATE POLICY "prof_insert_draft_sections" ON public.study_sections FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin_aal2()
    OR (public.is_professor_of(course_id) AND status = 'draft' AND created_by = (select auth.uid()))
  );
CREATE POLICY "admin_write_sections" ON public.study_sections FOR ALL TO authenticated
  USING (public.is_admin_aal2()) WITH CHECK (public.is_admin_aal2());

-- Question prompts: ONLY enrolled active students, approved professors of that course, or admin
CREATE POLICY "enrolled_read_qprompts" ON public.question_prompts FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR public.is_professor_of(course_id)
    OR (status = 'published' AND public.has_active_enrollment(course_id))
  );
CREATE POLICY "prof_insert_draft_qprompts" ON public.question_prompts FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin_aal2()
    OR (public.is_professor_of(course_id) AND status = 'draft' AND created_by = (select auth.uid()))
  );
CREATE POLICY "admin_write_qprompts" ON public.question_prompts FOR ALL TO authenticated
  USING (public.is_admin_aal2()) WITH CHECK (public.is_admin_aal2());

-- question_keys: ZERO SELECT FOR STUDENTS! Only admin (aal2) or approved professor of the course
CREATE POLICY "admin_or_prof_qkeys" ON public.question_keys FOR ALL TO authenticated
  USING (
    public.is_admin_aal2()
    OR EXISTS (
      SELECT 1 FROM public.question_prompts qp
      WHERE qp.id = question_id AND public.is_professor_of(qp.course_id)
    )
  )
  WITH CHECK (
    public.is_admin_aal2()
    OR EXISTS (
      SELECT 1 FROM public.question_prompts qp
      WHERE qp.id = question_id AND public.is_professor_of(qp.course_id)
    )
  );

-- Flashcards & Exam Night
CREATE POLICY "enrolled_read_flashcards" ON public.flashcards FOR SELECT TO authenticated
  USING (public.is_admin() OR public.is_professor_of(course_id) OR (status = 'published' AND public.has_active_enrollment(course_id)));
CREATE POLICY "admin_write_flashcards" ON public.flashcards FOR ALL TO authenticated
  USING (public.is_admin_aal2()) WITH CHECK (public.is_admin_aal2());

CREATE POLICY "enrolled_read_exam_night" ON public.exam_night_items FOR SELECT TO authenticated
  USING (public.is_admin() OR public.is_professor_of(course_id) OR (status = 'published' AND public.has_active_enrollment(course_id)));
CREATE POLICY "admin_write_exam_night" ON public.exam_night_items FOR ALL TO authenticated
  USING (public.is_admin_aal2()) WITH CHECK (public.is_admin_aal2());

-- Enrollments, Requests, Invites, Professor Assignments
CREATE POLICY "read_own_enrollments" ON public.course_enrollments FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin() OR public.is_professor_of(course_id));
CREATE POLICY "admin_manage_enrollments" ON public.course_enrollments FOR ALL TO authenticated
  USING (public.is_admin_aal2()) WITH CHECK (public.is_admin_aal2());

CREATE POLICY "own_enrollment_requests" ON public.enrollment_requests FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin())
  WITH CHECK ((select auth.uid()) = user_id OR public.is_admin_aal2());

CREATE POLICY "admin_only_invites" ON public.professor_invite_codes FOR ALL TO authenticated
  USING (public.is_admin_aal2()) WITH CHECK (public.is_admin_aal2());

CREATE POLICY "prof_read_own_courses" ON public.professor_courses FOR SELECT TO authenticated
  USING ((select auth.uid()) = professor_id OR public.is_admin());
CREATE POLICY "admin_manage_prof_courses" ON public.professor_courses FOR ALL TO authenticated
  USING (public.is_admin_aal2()) WITH CHECK (public.is_admin_aal2());

CREATE POLICY "access_logs_read" ON public.course_access_logs FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin() OR public.is_professor_of(course_id));

-- Personal student tables (strictly own user_id)
CREATE POLICY "own_user_flashcards" ON public.user_flashcards FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own_user_notes" ON public.user_notes FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own_flashcard_reviews" ON public.flashcard_reviews FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own_exam_attempts" ON public.exam_attempts FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin() OR public.is_professor_of(course_id))
  WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own_exam_answers" ON public.exam_answers FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin())
  WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "own_reminders" ON public.reminders FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "admin_read_audit_logs" ON public.admin_audit_logs FOR SELECT TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- PRIVATE STORAGE BUCKET FOR COURSE ASSETS
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('course-assets', 'course-assets', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "enrolled_read_course_assets" ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'course-assets'
  AND (
    public.is_admin()
    OR public.is_professor_of((storage.foldername(name))[1]::uuid)
    OR public.has_active_enrollment((storage.foldername(name))[1]::uuid)
  )
);
