import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import LogoutButton from "@/components/LogoutButton";
import AdminSubNav from "@/components/AdminSubNav";
import NotesUploadPanel from "@/components/NotesUploadPanel";
import AdminSiteClient from "./AdminSiteClient";

export const dynamic = "force-dynamic";

export default async function AdminSitePage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?next=/admin/site");
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRow?.role !== "admin") {
    redirect("/catalog");
  }

  const [majorsRes, semestersRes, coursesRes, notesRes] = await Promise.all([
    supabase.from("majors").select("id", { count: "exact", head: true }),
    supabase.from("semesters").select("id", { count: "exact", head: true }),
    supabase
      .from("courses")
      .select("id, title, instructor_name, status")
      .order("sort_order")
      .order("title"),
    supabase
      .from("course_notes")
      .select("id, course_id, note_type, title, storage_path, status, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const courses = coursesRes.data ?? [];
  const courseMap = new Map(courses.map((c) => [c.id, c]));

  const uploadCourses = courses
    .filter((c) => c.status === "published")
    .map((c) => ({
      id: c.id,
      title: c.title,
      instructor_name: c.instructor_name ?? undefined,
    }));

  const notesList = (notesRes.data ?? []).map((n) => ({
    id: n.id,
    title: n.title,
    noteType: n.note_type as "professor_note" | "student_handwritten" | "ai_summary",
    courseTitle: courseMap.get(n.course_id)?.title ?? "درس",
    hasPdf: Boolean(n.storage_path),
    status: n.status,
    createdAt: n.created_at,
  }));

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader rightSlot={<LogoutButton />} />
      <main id="main-content" className="mx-auto max-w-6xl space-y-6 px-4 pb-20 pt-6 md:px-6">
        <AdminSubNav
          activeTab="site"
          title="مدیریت سایت و منابع آموزشی"
          subtitle="آپلود مستقیم جزوات PDF مصور برای تمام دروس، بررسی ساختار رشته‌ها و مدیریت منابع منتشرشده."
        />

        <NotesUploadPanel courses={uploadCourses} />

        <AdminSiteClient
          counts={{
            majors: majorsRes.count ?? 0,
            semesters: semestersRes.count ?? 0,
            courses: courses.length,
            notes: notesList.length,
          }}
          initialNotes={notesList}
        />
      </main>
    </div>
  );
}
