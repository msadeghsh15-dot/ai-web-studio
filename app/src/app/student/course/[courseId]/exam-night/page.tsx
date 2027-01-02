import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, LogIn, UserPlus } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import CourseSectionNav from "@/components/CourseSectionNav";
import StudentBottomNav from "@/components/StudentBottomNav";
import PublicBottomNav from "@/components/PublicBottomNav";
import LogoutButton from "@/components/LogoutButton";
import ExamNightSprintClient, { type ExamNightCard } from "./ExamNightSprintClient";

export default async function CourseExamNightPage({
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
    const { data: enrollments } = await supabase
      .from("course_enrollments")
      .select("starts_at, expires_at, revoked_at")
      .eq("user_id", user.id)
      .eq("course_id", courseId);

    const now = Date.now();
    hasActiveEnrollment = (enrollments ?? []).some(
      (e) =>
        !e.revoked_at &&
        new Date(e.starts_at).getTime() <= now &&
        now < new Date(e.expires_at).getTime()
    );
  }

  // Only query protected exam_night_items when authenticated AND actively enrolled
  const items: ExamNightCard[] =
    user && hasActiveEnrollment
      ? (((
          await supabase
            .from("exam_night_items")
            .select("id, kind, content_md, source_ref")
            .eq("course_id", courseId)
            .eq("status", "published")
            .order("created_at", { ascending: true })
        ).data ?? []) as ExamNightCard[])
      : [];

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader rightSlot={user ? <LogoutButton /> : undefined} />

      <main id="main-content" className="mx-auto max-w-5xl space-y-6 px-4 pb-28 pt-6 md:px-6">
        <CourseSectionNav
          courseId={courseId}
          courseTitle={course.title}
          instructorName={course.instructor_name ?? ""}
          activeTab="exam-night"
        />

        {!user || !hasActiveEnrollment ? (
          <section className="luxury-panel flex flex-col items-center gap-4 rounded-[1.75rem] p-8 text-center">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-gold/50 bg-recessed text-amber">
              <Lock className="h-7 w-7" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-extrabold text-ink">
              دسترسی به بخش شب امتحان نیازمند اشتراک فعال است
            </h2>
            <p className="max-w-md text-sm leading-7 text-muted">
              برای دسترسی به خلاصه طلایی شب امتحان، دام‌های تستی و تایمر مرور سریع ۵، ۱۵ و ۲۵ دقیقه‌ای، باید اشتراک این درس فعال باشد.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {!user ? (
                <>
                  <Link
                    href={`/auth/login?next=/student/course/${courseId}/exam-night`}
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
          </section>
        ) : (
          <ExamNightSprintClient items={items} />
        )}
      </main>

      {user ? <StudentBottomNav courseId={courseId} /> : <PublicBottomNav />}
    </div>
  );
}
