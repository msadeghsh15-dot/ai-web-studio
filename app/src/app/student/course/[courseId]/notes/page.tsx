import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, LogIn, UserPlus } from "@/components/AppIcon";
import { createServerSupabase } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import CourseSectionNav from "@/components/CourseSectionNav";
import StudentBottomNav from "@/components/StudentBottomNav";
import PublicBottomNav from "@/components/PublicBottomNav";
import LogoutButton from "@/components/LogoutButton";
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

  const { data: course } = await supabase
    .from("courses")
    .select("id, title, instructor_name")
    .eq("id", courseId)
    .eq("status", "published")
    .maybeSingle();

  if (!course) {
    notFound();
  }

  let hasAccess = false;
  if (user) {
    const [{ data: enrollments }, { data: roleRow }, { data: profAssignment }] = await Promise.all([
      supabase
        .from("course_enrollments")
        .select("starts_at, expires_at, revoked_at")
        .eq("user_id", user.id)
        .eq("course_id", courseId),
      supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle(),
      supabase
        .from("professor_courses")
        .select("approval_status")
        .eq("professor_id", user.id)
        .eq("course_id", courseId)
        .eq("approval_status", "approved")
        .maybeSingle(),
    ]);

    const now = Date.now();
    const hasActiveEnrollment = (enrollments ?? []).some(
      (e) =>
        !e.revoked_at &&
        new Date(e.starts_at).getTime() <= now &&
        now < new Date(e.expires_at).getTime()
    );

    hasAccess =
      hasActiveEnrollment || roleRow?.role === "admin" || Boolean(profAssignment);
  }

  // Only fetch protected course_notes when authenticated AND authorized (enrolled / professor / admin)
  const notes: ProtectedCourseNote[] =
    user && hasAccess
      ? (((
          await supabase
            .from("course_notes")
            .select("id, note_type, title, summary, page_count, content_markdown, storage_path")
            .eq("course_id", courseId)
            .eq("status", "published")
            .order("sort_order")
        ).data ?? []) as ProtectedCourseNote[])
      : [];

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader rightSlot={user ? <LogoutButton /> : undefined} />

      <main id="main-content" className="mx-auto max-w-5xl space-y-6 px-4 pb-28 pt-6 md:px-6">
        <CourseSectionNav
          courseId={courseId}
          courseTitle={course.title}
          instructorName={course.instructor_name ?? ""}
          activeTab="notes"
        />

        {!user || !hasAccess ? (
          <section className="luxury-panel overflow-hidden rounded-[2rem] text-center">
            <div className="relative h-44 w-full overflow-hidden bg-[#0C120F] sm:h-52">
              <img
                src="/media/section-notes.webp"
                alt="بخش جزوات درس"
                width={800}
                height={450}
                className="h-full w-full object-cover opacity-80"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0C120F]/90 via-[#0C120F]/30 to-transparent"
              />
              <span className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full border border-[#D9B36A]/55 bg-[#0C120F]/75 px-3 py-1 text-xs font-bold text-[#FFFDF7] backdrop-blur-sm">
                <Lock className="h-3.5 w-3.5 text-[#D9B36A]" aria-hidden="true" />
                بخش جزوات · نیازمند اشتراک
              </span>
            </div>
            <div className="flex flex-col items-center gap-4 p-6 sm:p-8">
              <h2 className="text-lg font-extrabold text-ink">
                دسترسی به بخش جزوات نیازمند اشتراک فعال است
              </h2>
              <p className="max-w-md text-sm leading-7 text-muted">
                برای مطالعه هر ۳ نوع جزوه این درس (جزوه استاد، جزوه دست‌نویس دانشجو و جزوه هوشمند AI) و ذخیره آفلاین امن درون‌سایتی، باید اشتراک این درس فعال باشد.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                {!user ? (
                  <>
                    <Link
                      href={`/auth/login?next=/student/course/${courseId}/notes`}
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
          <ProtectedNotesClient
            userScope={user.id}
            watermarkLabel={user.email ?? user.id.slice(0, 8)}
            notes={notes}
          />
        )}
      </main>

      {user ? <StudentBottomNav courseId={courseId} /> : <PublicBottomNav />}
    </div>
  );
}
