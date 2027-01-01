import { notFound } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { timingSafeSlugMatch } from "@/lib/env";
import AdminDashboardClient, { type AdminDashboardProps } from "./AdminDashboardClient";

export default async function SecretAdminPortalPage({
  params,
}: {
  params: Promise<{ secretSlug: string }>;
}) {
  const { secretSlug } = await params;

  // Timing-safe cloak: return 404 if slug is unset or mismatched
  if (!timingSafeSlugMatch(secretSlug, process.env.ADMIN_PORTAL_SLUG)) {
    notFound();
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
        <div className="rounded-3xl border border-line bg-surface p-6">
          <h1 className="text-xl font-extrabold">ورود محرمانه مدیر کل</h1>
          <p className="mt-2 text-sm text-muted">
            ابتدا با حساب مدیر وارد شوید و تأیید دومرحله‌ای (2FA / TOTP) را فعال کنید. تمام عملیات مدیریتی در دیتابیس با شرط <code>aal2</code> محافظت می‌شوند.
          </p>
        </div>
      </main>
    );
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRow?.role !== "admin") {
    notFound();
  }

  const [{ data: aalData }, majorsRes, semestersRes, coursesRes, chaptersRes, enrollmentsRes, profRes, draftSections, draftQuestions] =
    await Promise.all([
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
      supabase.from("majors").select("id, title, slug, status").order("sort_order"),
      supabase.from("semesters").select("id, major_id, term_number, title, status").order("term_number"),
      supabase.from("courses").select("id, semester_id, title, slug, status").order("sort_order"),
      supabase.from("chapters").select("id, course_id, title, status").order("sort_order"),
      supabase
        .from("enrollments")
        .select("id, user_id, course_id, starts_at, expires_at, revoked_at, note")
        .order("created_at", { ascending: false })
        .limit(25),
      supabase
        .from("professor_courses")
        .select("id, professor_id, course_id, approval_status")
        .eq("approval_status", "pending"),
      supabase
        .from("study_sections")
        .select("id, title, source_ref, is_uncertain")
        .eq("status", "draft")
        .limit(25),
      supabase
        .from("question_prompts")
        .select("id, prompt, source_ref, is_uncertain")
        .eq("status", "draft")
        .limit(25),
    ]);

  const draftQueue: AdminDashboardProps["draftQueue"] = [
    ...(draftSections.data ?? []).map((s) => ({
      id: s.id,
      table: "study_sections" as const,
      label: `بخش مطالعه: ${s.title}`,
      source_ref: s.source_ref,
      is_uncertain: s.is_uncertain,
    })),
    ...(draftQuestions.data ?? []).map((q) => ({
      id: q.id,
      table: "question_prompts" as const,
      label: `سؤال: ${q.prompt.slice(0, 70)}`,
      source_ref: q.source_ref,
      is_uncertain: q.is_uncertain,
    })),
  ];

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <header className="rounded-3xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-extrabold">پنل محرمانه مدیر کل — دفتر مطالعه</h1>
        <p className="mt-1 text-sm text-muted">
          مدیریت بدون کدنویسی ساختار درسی، اشتراک زمان‌دار دانشجویان، کد یک‌بارمصرف استاد، صف تأیید پیش‌نویس و ورود گروهی JSON.
        </p>
      </header>

      <AdminDashboardClient
        aalLevel={aalData?.currentLevel ?? "aal1"}
        majors={majorsRes.data ?? []}
        semesters={semestersRes.data ?? []}
        courses={coursesRes.data ?? []}
        chapters={chaptersRes.data ?? []}
        enrollments={enrollmentsRes.data ?? []}
        pendingProfessorCourses={profRes.data ?? []}
        draftQueue={draftQueue}
      />
    </main>
  );
}
