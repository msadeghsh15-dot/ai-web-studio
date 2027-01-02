import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, BookMarked, Brain, CheckCircle2, Layers, Lock, Sparkles } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import CourseSectionNav from "@/components/CourseSectionNav";
import StudentBottomNav from "@/components/StudentBottomNav";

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

  if (!user) {
    redirect(`/auth/login?next=/student/course/${courseId}/learn`);
  }

  const [courseRes, enrollmentsRes, chaptersRes, flashcardsRes, questionsRes] = await Promise.all([
    supabase
      .from("courses")
      .select("id, title, instructor_name")
      .eq("id", courseId)
      .eq("status", "published")
      .maybeSingle(),
    supabase
      .from("course_enrollments")
      .select("starts_at, expires_at, revoked_at")
      .eq("user_id", user.id)
      .eq("course_id", courseId),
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

  if (!courseRes.data) {
    notFound();
  }

  const now = Date.now();
  const hasActiveEnrollment = (enrollmentsRes.data ?? []).some(
    (e) =>
      !e.revoked_at &&
      new Date(e.starts_at).getTime() <= now &&
      now < new Date(e.expires_at).getTime()
  );

  const chapters = chaptersRes.data ?? [];
  const flashcardCount = flashcardsRes.count ?? 0;
  const questionCount = questionsRes.count ?? 0;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader />

      <main id="main-content" className="mx-auto max-w-5xl space-y-6 px-4 pb-28 pt-6 md:px-6">
        <CourseSectionNav
          courseId={courseId}
          courseTitle={courseRes.data.title}
          instructorName={courseRes.data.instructor_name ?? ""}
          activeTab="learn"
        />

        {!hasActiveEnrollment ? (
          <section className="luxury-panel flex flex-col items-center gap-4 rounded-[1.75rem] p-8 text-center">
            <Lock className="h-9 w-9 text-brand" aria-hidden="true" />
            <h2 className="text-lg font-extrabold text-ink">بخش مرور و یادگیری این درس قفل است</h2>
            <p className="max-w-md text-sm leading-7 text-muted">
              پس از فعال‌سازی این درس، به درس‌نامه‌ها، فلش‌کارت‌های سه‌بعدی SM-2، تمرین‌های ۸گانه، یادداشت شخصی و رقابت با حریف سایه دسترسی خواهید داشت.
            </p>
            <Link
              href="/catalog"
              className="btn-luxury-primary inline-flex min-h-[48px] items-center rounded-2xl px-6 text-sm font-bold"
            >
              بازگشت به کاتالوگ دروس
            </Link>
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

            {/* Chapter Mastery Path (Khan Academy style) */}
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

      <StudentBottomNav />
    </div>
  );
}
