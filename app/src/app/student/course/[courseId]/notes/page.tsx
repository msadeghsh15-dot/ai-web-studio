import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import CourseSectionNav from "@/components/CourseSectionNav";
import StudentBottomNav from "@/components/StudentBottomNav";
import ProtectedNotesClient, { type ProtectedCourseNote } from "./ProtectedNotesClient";

export default async function CourseNotesPage({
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
    redirect(`/auth/login?next=/student/course/${courseId}/notes`);
  }

  const [courseRes, enrollmentsRes, notesRes] = await Promise.all([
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
      .from("course_notes")
      .select("id, note_type, title, summary, page_count, content_markdown")
      .eq("course_id", courseId)
      .eq("status", "published")
      .order("sort_order"),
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

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader />

      <main id="main-content" className="mx-auto max-w-5xl space-y-6 px-4 pb-28 pt-6 md:px-6">
        <CourseSectionNav
          courseId={courseId}
          courseTitle={courseRes.data.title}
          instructorName={courseRes.data.instructor_name ?? ""}
          activeTab="notes"
        />

        {!hasActiveEnrollment ? (
          <section className="luxury-panel flex flex-col items-center gap-4 rounded-[1.75rem] p-8 text-center">
            <Lock className="h-9 w-9 text-brand" aria-hidden="true" />
            <h2 className="text-lg font-extrabold text-ink">دسترسی به جزوات این درس قفل است</h2>
            <p className="max-w-md text-sm leading-7 text-muted">
              برای مشاهده جزوه استاد، جزوه دست‌نویس دانشجو و جزوه AI این درس، ابتدا از کاتالوگ درخواست فعال‌سازی ارسال کنید.
            </p>
            <Link
              href="/catalog"
              className="btn-luxury-primary inline-flex min-h-[48px] items-center rounded-2xl px-6 text-sm font-bold"
            >
              بازگشت به کاتالوگ دروس
            </Link>
          </section>
        ) : (
          <ProtectedNotesClient
            userScope={user.id}
            watermarkLabel={user.email ?? user.id.slice(0, 8)}
            notes={(notesRes.data ?? []) as ProtectedCourseNote[]}
          />
        )}
      </main>

      <StudentBottomNav />
    </div>
  );
}
