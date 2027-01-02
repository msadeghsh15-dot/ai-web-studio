import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookMarked,
  Brain,
  CheckCircle2,
  Layers,
  Lock,
  LogIn,
  Sparkles,
  UserPlus,
} from "@/components/AppIcon";
import { createServerSupabase } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import CourseSectionNav from "@/components/CourseSectionNav";
import StudentBottomNav from "@/components/StudentBottomNav";
import PublicBottomNav from "@/components/PublicBottomNav";
import LogoutButton from "@/components/LogoutButton";

export default async function CourseLearnPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: course } = await supabase
    .from("courses")
    .select("id, title, instructor_name")
    .eq("id", courseId)
    .eq("status", "published")
    .maybeSingle();

  if (!course) {
    notFound();
  }

  let hasActiveEnrollment = false;
  if (user) {
    const [{ data: enrollments }, { data: roleRow }] = await Promise.all([
      supabase
        .from("course_enrollments")
        .select("starts_at, expires_at, revoked_at")
        .eq("user_id", user.id)
        .eq("course_id", courseId),
      supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle(),
    ]);

    const now = Date.now();
    const enrolled = (enrollments ?? []).some(
      (e) =>
        !e.revoked_at &&
        new Date(e.starts_at).getTime() <= now &&
        now < new Date(e.expires_at).getTime()
    );
    hasActiveEnrollment = enrolled || roleRow?.role === "admin";
  }

  // Only query protected study counts & chapters when actively enrolled
  let chapters: { id: string; title: string; preview_summary: string | null; sort_order: number }[] =
    [];
  let flashcardCount = 0;
  let questionCount = 0;

  if (user && hasActiveEnrollment) {
    const [chaptersRes, flashcardsRes, questionsRes] = await Promise.all([
      supabase
        .from("chapters")
        .select("id, title, preview_summary, sort_order")
        .eq("course_id", courseId)
        .eq("status", "published")
        .order("sort_order"),
      supabase
        .from("flashcards")
        .select("id", { count: "exact", head: true })
        .eq("course_id", courseId)
        .eq("status", "published"),
      supabase
        .from("question_prompts")
        .select("id", { count: "exact", head: true })
        .eq("course_id", courseId)
        .eq("status", "published"),
    ]);
    chapters = chaptersRes.data ?? [];
    flashcardCount = flashcardsRes.count ?? 0;
    questionCount = questionsRes.count ?? 0;
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader rightSlot={user ? <LogoutButton /> : undefined} />

      <main id="main-content" className="mx-auto max-w-5xl space-y-6 px-4 pb-28 pt-6 md:px-6">
        <CourseSectionNav
          courseId={courseId}
          courseTitle={course.title}
          instructorName={course.instructor_name ?? ""}
          activeTab="learn"
        />

        {!user || !hasActiveEnrollment ? (
          <section className="luxury-panel overflow-hidden rounded-[2rem] text-center">
            <div className="relative h-44 w-full overflow-hidden bg-[#0C120F] sm:h-52">
              <img src="/media/section-learn.webp" alt="بخش مرور و یادگیری درس" width={800} height={450} className="h-full w-full object-cover opacity-80" />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0C120F]/90 via-[#0C120F]/30 to-transparent" />
              <span className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full border border-[#D9B36A]/55 bg-[#0C120F]/75 px-3 py-1 text-xs font-bold text-[#FFFDF7] backdrop-blur-sm">
                <Lock className="h-3.5 w-3.5 text-[#D9B36A]" aria-hidden="true" />
                مرور و یادگیری · نیازمند اشتراک
              </span>
            </div>
            <div className="flex flex-col items-center gap-4 p-6 sm:p-8">
            <h2 className="text-lg font-extrabold text-ink">
              دسترسی به بخش مرور و یادگیری نیازمند اشتراک فعال است
            </h2>
            <p className="max-w-md text-sm leading-7 text-muted">
              پس از فعال‌سازی اشتراک این درس، به درس‌نامه‌ها، فلش‌کارت‌های سه‌بعدی SM-2، تمرین‌های ۸گانه، یادداشت شخصی و رقابت با حریف سایه دسترسی کامل خواهید داشت.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {!user ? (
                <>
                  <Link
                    href={`/auth/login?next=/student/course/${courseId}/learn`}
                    className="btn-luxury-primary inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-6 text-sm font-bold"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    ورود و فعال‌سازی اشتراک
                  </Link>
                  <Link
                    href="/auth/register"
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-line bg-recessed px-5 text-sm font-bold text-ink hover:border-brand/45"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    ساخت حساب دانشجویی
                  </Link>
                </>
              ) : (
                <Link
                  href="/catalog"
                  className="btn-luxury-primary inline-flex min-h-[48px] items-center rounded-2xl px-6 text-sm font-bold"
                >
                  درخواست فعال‌سازی اشتراک درس
                </Link>
              )}
            </div>
            </div>
          </section>
        ) : (
          <div className="space-y-6">
            {/* 3 Actionable Learning Modules */}
            <section className="grid gap-3 sm:grid-cols-3">
              <Link
                href={`/student/course/${courseId}#study`}
                className="card-interactive luxury-card-soft flex flex-col justify-between gap-3 rounded-3xl p-5"
              >
                <div className="flex items-center gap-2.5 text-brand">
                  <BookMarked className="h-5 w-5" aria-hidden="true" />
                  <h2 className="text-base font-extrabold text-ink">درس‌نامه و یادداشت</h2>
                </div>
                <p className="text-xs leading-6 text-muted">
                  مطالعه فصل‌به‌فصل با ارجاع صفحه جزوه و یادداشت خصوصی برای هر بخش.
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-brand">
                  ورود به درس‌نامه
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>

              <Link
                href={`/student/course/${courseId}#flashcards`}
                className="card-interactive luxury-card-soft flex flex-col justify-between gap-3 rounded-3xl p-5"
              >
                <div className="flex items-center gap-2.5 text-progress">
                  <Brain className="h-5 w-5" aria-hidden="true" />
                  <h2 className="text-base font-extrabold text-ink">فلش‌کارت SM-2</h2>
                </div>
                <p className="text-xs leading-6 text-muted">
                  مرور فاصله‌دار هوشمند برای تثبیت بلندمدت مفاهیم
                  {flashcardCount > 0 ? ` (${flashcardCount.toLocaleString("fa-IR")} کارت)` : ""}.
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-brand">
                  شروع جلسه مرور
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>

              <Link
                href={`/student/course/${courseId}#practice`}
                className="card-interactive luxury-card-soft flex flex-col justify-between gap-3 rounded-3xl p-5"
              >
                <div className="flex items-center gap-2.5 text-amber">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                  <h2 className="text-base font-extrabold text-ink">تمرین ۸گانه و حریف سایه</h2>
                </div>
                <p className="text-xs leading-6 text-muted">
                  تصحیح امن سمت سرور و مقایسه سالم با میانگین کلاس
                  {questionCount > 0 ? ` (${questionCount.toLocaleString("fa-IR")} سؤال)` : ""}.
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-brand">
                  شروع تمرین
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            </section>

            {/* Chapter Mastery Path */}
            <section className="luxury-panel rounded-[1.75rem] p-5 sm:p-7">
              <div className="flex items-center justify-between gap-2 border-b border-line pb-4">
                <div className="flex items-center gap-2">
                  <Layers className="h-5 w-5 text-brand" aria-hidden="true" />
                  <h2 className="text-lg font-extrabold text-ink">مسیر فصل‌ها و تسلط</h2>
                </div>
                <span className="rounded-full border border-gold/45 bg-recessed px-3 py-1 text-xs font-bold text-brand">
                  {chapters.length.toLocaleString("fa-IR")} فصل
                </span>
              </div>

              {chapters.length === 0 ? (
                <p className="mt-4 text-sm leading-7 text-muted">
                  به محض افزودن جزوه و فصل‌های این درس، نقشه فصل‌به‌فصل مطالعه و تسلط شما در این بخش فعال می‌شود.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {chapters.map((ch, idx) => (
                    <Link
                      key={ch.id}
                      href={`/student/course/${courseId}?chapter=${ch.id}`}
                      className="card-interactive flex min-h-[64px] items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-recessed text-xs font-extrabold text-brand">
                          {(idx + 1).toLocaleString("fa-IR")}
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-extrabold text-ink">{ch.title}</h3>
                          {ch.preview_summary && (
                            <p className="truncate text-xs text-muted">{ch.preview_summary}</p>
                          )}
                        </div>
                      </div>
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {user ? <StudentBottomNav courseId={courseId} /> : <PublicBottomNav />}
    </div>
  );
}
