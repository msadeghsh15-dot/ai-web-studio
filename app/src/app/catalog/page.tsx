import { Suspense } from "react";
import { createServerSupabase } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import PublicBottomNav from "@/components/PublicBottomNav";
import StudentBottomNav from "@/components/StudentBottomNav";
import LogoutButton from "@/components/LogoutButton";
import CatalogClient from "./CatalogClient";

export default async function CatalogPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [majorsRes, semestersRes, coursesRes, enrollmentsRes, requestsRes] = await Promise.all([
    supabase
      .from("majors")
      .select("id, title, hairline_figure")
      .eq("status", "published")
      .order("sort_order"),
    supabase
      .from("semesters")
      .select("id, major_id, term_number, title")
      .eq("status", "published")
      .order("term_number"),
    supabase
      .from("courses")
      .select("id, semester_id, title, instructor_name, description, price_label")
      .eq("status", "published")
      .order("sort_order"),
    user
      ? supabase
          .from("course_enrollments")
          .select("course_id, starts_at, expires_at, revoked_at")
          .eq("user_id", user.id)
          .order("expires_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    user
      ? supabase
          .from("enrollment_requests")
          .select("course_id")
          .eq("user_id", user.id)
          .eq("status", "pending")
      : Promise.resolve({ data: [] }),
  ]);

  const courses = (coursesRes.data ?? []).map((c) => ({
    ...c,
    instructor_name: c.instructor_name ?? "",
  }));

  let isAdminUser = false;
  if (user) {
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
    isAdminUser = roleRow?.role === "admin";
  }

  const now = Date.now();
  const activeExpiresByCourse: Record<string, string> = {};
  if (isAdminUser) {
    const farFuture = new Date("2099-12-31T23:59:59.000Z").toISOString();
    for (const c of courses) {
      activeExpiresByCourse[c.id] = farFuture;
    }
  }
  for (const en of enrollmentsRes.data ?? []) {
    if (
      !en.revoked_at &&
      new Date(en.starts_at).getTime() <= now &&
      now < new Date(en.expires_at).getTime()
    ) {
      if (!activeExpiresByCourse[en.course_id]) {
        activeExpiresByCourse[en.course_id] = en.expires_at;
      }
    }
  }

  const pendingRequestCourseIds = (requestsRes.data ?? []).map((r) => r.course_id);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader
        currentPath="/catalog"
        rightSlot={user ? <LogoutButton /> : undefined}
      />

      <main id="main-content" className="mx-auto max-w-6xl space-y-6 px-4 pb-8 pt-6 md:px-6">
        <header className="luxury-panel rounded-[1.75rem] p-5 sm:p-7">
          <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">کاتالوگ دروس علوم پزشکی</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-muted sm:text-base">
            {courses.length > 0
              ? "رشته، ترم و نام استاد هر درس را ببینید؛ با لمس هر درس، پنل جزئیات و درخواست فعال‌سازی از پایین باز می‌شود."
              : "ساختار کتابخانه دانشگاه علوم پزشکی بر پایه رشته ← ترم ← درس و استاد؛ با انتشار درس‌های جدید، فهرست همین‌جا نمایش داده می‌شود."}
          </p>
        </header>

        <CatalogClient
          isLoggedIn={Boolean(user)}
          majors={majorsRes.data ?? []}
          semesters={semestersRes.data ?? []}
          courses={courses}
          activeExpiresByCourse={activeExpiresByCourse}
          pendingRequestCourseIds={pendingRequestCourseIds}
        />
      </main>

      <SiteFooter />

      {user ? (
        <Suspense fallback={null}>
          <StudentBottomNav />
        </Suspense>
      ) : (
        <PublicBottomNav />
      )}
    </div>
  );
}
