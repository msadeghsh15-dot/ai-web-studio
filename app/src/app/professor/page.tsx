import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import NotesUploadPanel, { type UploadCourseOption } from "@/components/NotesUploadPanel";
import ProfessorDashboardClient from "./ProfessorDashboardClient";

export default async function ProfessorHomePage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/professor/login");
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRow?.role !== "professor" && roleRow?.role !== "admin") {
    redirect("/professor/login");
  }

  const isAdmin = roleRow?.role === "admin";

  const [{ data: profile }, { data: assignments }, { data: allPublishedCourses }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase
      .from("professor_courses")
      .select("course_id, approval_status, courses(id, title, instructor_name, section_types)")
      .eq("professor_id", user.id),
    isAdmin
      ? supabase
          .from("courses")
          .select("id, title, instructor_name")
          .eq("status", "published")
          .order("sort_order")
          .order("title")
      : Promise.resolve({ data: [] as UploadCourseOption[] }),
  ]);

  const approvedCourses: Array<{ id: string; title: string; section_types: string[] }> = [];
  const pendingCourses: Array<{ id: string; title: string }> = [];
  const professorUploadCourses: UploadCourseOption[] = [];

  for (const row of assignments ?? []) {
    const course = Array.isArray(row.courses) ? row.courses[0] : row.courses;
    if (!course) continue;
    if (row.approval_status === "approved") {
      approvedCourses.push({
        id: course.id,
        title: course.title,
        section_types: Array.isArray(course.section_types) ? course.section_types : [],
      });
      professorUploadCourses.push({
        id: course.id,
        title: course.title,
        instructor_name: course.instructor_name ?? undefined,
      });
    } else if (row.approval_status === "pending") {
      pendingCourses.push({ id: course.id, title: course.title });
    }
  }

  const uploadCourses: UploadCourseOption[] = isAdmin
    ? (allPublishedCourses ?? []).map((c) => ({
        id: c.id,
        title: c.title,
        instructor_name: c.instructor_name ?? undefined,
      }))
    : professorUploadCourses;

  const approvedIds = approvedCourses.map((c) => c.id);
  const { data: chapters } = approvedIds.length
    ? await supabase
        .from("chapters")
        .select("id, course_id, title")
        .in("course_id", approvedIds)
        .order("sort_order")
    : { data: [] };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <header className="rounded-3xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-extrabold">
          پنل اساتید — خوش آمدید {profile?.full_name ?? "استاد گرامی"}
        </h1>
        <p className="mt-1 text-sm text-muted">
          آپلود مستقیم جزوات PDF با تمام تصاویر و نمودارها، افزودن سؤال برای دروس تأییدشده و بررسی فعالیت دانشجویان.
        </p>
      </header>

      <NotesUploadPanel courses={uploadCourses} />

      <ProfessorDashboardClient
        professorName={profile?.full_name ?? "استاد"}
        approvedCourses={approvedCourses}
        pendingCourses={pendingCourses}
        chapters={chapters ?? []}
      />
    </main>
  );
}
