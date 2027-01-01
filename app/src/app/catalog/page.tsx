import { Suspense } from "react";
import { createServerSupabase } from "@/lib/supabase/server";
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
      .select("id, semester_id, title, description, price_label")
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

  const now = Date.now();
  const activeExpiresByCourse: Record<string, string> = {};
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
    <main className="mx-auto max-w-5xl space-y-6 px-4 pb-24 pt-8">
      <header className="flex flex-wrap items-start justify-between gap-3 rounded-3xl border border-line bg-surface p-6">
        <div>
        <h1 className="text-2xl font-extrabold">کاتالوگ دروس و رشته‌ها</h1>
        <p className="mt-1 text-sm text-muted">
          ساختار رشته ← ترم ← درس را ببین، سرفصل‌ها را بررسی کن و برای بازشدن هر درس درخواست فعال‌سازی بفرست.
        </p>
        </div>
        {user && <LogoutButton />}
      </header>

      <CatalogClient
        isLoggedIn={Boolean(user)}
        majors={majorsRes.data ?? []}
        semesters={semestersRes.data ?? []}
        courses={coursesRes.data ?? []}
        activeExpiresByCourse={activeExpiresByCourse}
        pendingRequestCourseIds={pendingRequestCourseIds}
      />

      <Suspense fallback={null}>
        <StudentBottomNav />
      </Suspense>
    </main>
  );
}
