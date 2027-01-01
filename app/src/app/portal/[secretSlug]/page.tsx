import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { timingSafeSlugMatch } from "@/lib/env";
import AdminDashboardClient, { type AdminDashboardProps } from "./AdminDashboardClient";

const PAGE_SIZE = 25;

export default async function SecretAdminPortalPage({
  params,
  searchParams,
}: {
  params: Promise<{ secretSlug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { secretSlug } = await params;
  const { page: pageParam } = await searchParams;
  const pageNum = Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1);
  const rangeFrom = (pageNum - 1) * PAGE_SIZE;
  const rangeTo = rangeFrom + PAGE_SIZE - 1;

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
        <div className="space-y-4 rounded-3xl border border-line bg-surface p-6">
          <h1 className="text-xl font-extrabold">ورود محرمانه مدیر کل</h1>
          <p className="text-sm text-muted">
            ابتدا با حساب مدیر وارد شوید و تأیید دومرحله‌ای (2FA / TOTP) را تکمیل کنید. تا پیش از احراز سطح{" "}
            <code dir="ltr">aal2</code> هیچ داده‌ای از دیتابیس بارگذاری نمی‌شود.
          </p>
          <Link
            href={`/auth/login?next=/portal/${encodeURIComponent(secretSlug)}`}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white dark:text-paper"
          >
            ورود به حساب مدیر
          </Link>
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

  // Enforce aal2 BEFORE fetching ANY admin data (Muse Round 4 security fix)
  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const currentAal = aalData?.currentLevel ?? "aal1";

  if (currentAal !== "aal2") {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4">
        <div className="space-y-4 rounded-3xl border border-amber/40 bg-surface p-6">
          <h1 className="text-xl font-extrabold text-amber">
            تأیید دومرحله‌ای (2FA / aal2) الزامی است
          </h1>
          <p className="text-sm leading-7 text-ink">
            حساب شما با نقش <strong>مدیر کل</strong> شناسایی شد، اما سطح احراز هویت نشست فعلی{" "}
            <code dir="ltr">{currentAal}</code> است. برای جلوگیری از افشای داده‌ها، تا زمان تکمیل چالش TOTP (سطح{" "}
            <code dir="ltr">aal2</code>) هیچ‌یک از جدول‌های اشتراک، درخواست‌ها و پیش‌نویس‌ها بارگذاری نمی‌شوند.
          </p>
          <p className="text-xs text-muted">
            پس از فعال‌سازی یا وارد کردن کد ۶ رقمی TOTP در Supabase Auth، صفحه را بازخوانی کنید.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/portal/${encodeURIComponent(secretSlug)}`}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white dark:text-paper"
            >
              بررسی مجدد سطح aal2
            </Link>
            <Link
              href="/catalog"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-line bg-paper px-4 text-sm font-bold text-ink"
            >
              بازگشت به کاتالوگ
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const [
    majorsRes,
    semestersRes,
    coursesRes,
    chaptersRes,
    enrollmentsRes,
    profRes,
    draftSections,
    draftQuestions,
    draftFlashcards,
    draftExamNight,
  ] = await Promise.all([
    supabase.from("majors").select("id, title, slug, status").order("sort_order"),
    supabase.from("semesters").select("id, major_id, term_number, title, status").order("term_number"),
    supabase.from("courses").select("id, semester_id, title, slug, status").order("sort_order"),
    supabase.from("chapters").select("id, course_id, title, status").order("sort_order"),
    supabase
      .from("course_enrollments")
      .select("id, user_id, course_id, starts_at, expires_at, revoked_at, note")
      .order("created_at", { ascending: false })
      .range(rangeFrom, rangeTo),
    supabase
      .from("professor_courses")
      .select("id, professor_id, course_id, approval_status")
      .eq("approval_status", "pending"),
    supabase
      .from("study_sections")
      .select("id, title, source_ref, is_uncertain")
      .eq("status", "draft")
      .range(rangeFrom, rangeTo),
    supabase
      .from("question_prompts")
      .select("id, prompt, source_ref, is_uncertain")
      .eq("status", "draft")
      .range(rangeFrom, rangeTo),
    supabase
      .from("flashcards")
      .select("id, front_text, source_ref, is_uncertain")
      .eq("status", "draft")
      .range(rangeFrom, rangeTo),
    supabase
      .from("exam_night_items")
      .select("id, kind, content_md, source_ref, is_uncertain")
      .eq("status", "draft")
      .range(rangeFrom, rangeTo),
  ]);

  // Verify which draft questions actually have an answer key
  const draftQuestionIds = (draftQuestions.data ?? []).map((q) => q.id);
  let keySet = new Set<string>();
  if (draftQuestionIds.length > 0) {
    const { data: keyRows } = await supabase
      .from("question_keys")
      .select("question_id")
      .in("question_id", draftQuestionIds);
    keySet = new Set((keyRows ?? []).map((k) => k.question_id));
  }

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
      label: `سؤال (${keySet.has(q.id) ? "دارای کلید" : "بدون کلید!"}): ${q.prompt.slice(0, 65)}`,
      source_ref: q.source_ref,
      is_uncertain: q.is_uncertain,
    })),
    ...(draftFlashcards.data ?? []).map((f) => ({
      id: f.id,
      table: "flashcards" as const,
      label: `فلش‌کارت: ${f.front_text.slice(0, 65)}`,
      source_ref: f.source_ref,
      is_uncertain: f.is_uncertain,
    })),
    ...(draftExamNight.data ?? []).map((e) => ({
      id: e.id,
      table: "exam_night_items" as const,
      label: `شب امتحان (${e.kind}): ${e.content_md.slice(0, 60)}`,
      source_ref: e.source_ref,
      is_uncertain: e.is_uncertain,
    })),
  ];

  const hasMore =
    (draftSections.data?.length ?? 0) === PAGE_SIZE ||
    (draftQuestions.data?.length ?? 0) === PAGE_SIZE ||
    (draftFlashcards.data?.length ?? 0) === PAGE_SIZE ||
    (draftExamNight.data?.length ?? 0) === PAGE_SIZE ||
    (enrollmentsRes.data?.length ?? 0) === PAGE_SIZE;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-surface p-6">
        <div>
          <h1 className="text-2xl font-extrabold">پنل محرمانه مدیر کل — دفتر مطالعه</h1>
          <p className="mt-1 text-sm text-muted">
            مدیریت بدون کدنویسی ساختار درسی، اشتراک زمان‌دار، کد ۱۲۸بیتی استاد، صف تأیید هر ۴ جدول و ورود گروهی اتمیک JSON.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          {pageNum > 1 && (
            <Link
              href={`/portal/${encodeURIComponent(secretSlug)}?page=${pageNum - 1}`}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-line bg-paper px-3"
            >
              صفحه قبل
            </Link>
          )}
          <span className="px-2 text-muted">صفحه {pageNum}</span>
          {hasMore && (
            <Link
              href={`/portal/${encodeURIComponent(secretSlug)}?page=${pageNum + 1}`}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-line bg-paper px-3"
            >
              صفحه بعد
            </Link>
          )}
        </div>
      </header>

      <AdminDashboardClient
        aalLevel={currentAal}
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
