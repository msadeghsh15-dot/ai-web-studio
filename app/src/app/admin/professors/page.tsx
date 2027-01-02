import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import LogoutButton from "@/components/LogoutButton";
import AdminSubNav from "@/components/AdminSubNav";
import AdminProfessorsClient from "./AdminProfessorsClient";

export const dynamic = "force-dynamic";

export default async function AdminProfessorsPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?next=/admin/professors");
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRow?.role !== "admin") {
    redirect("/catalog");
  }

  const [{ data: usersData }, { data: assignments }] = await Promise.all([
    supabase.rpc("admin_list_auth_users"),
    supabase
      .from("professor_courses")
      .select("id, professor_id, course_id, approval_status, created_at, courses(title, instructor_name)")
      .order("created_at", { ascending: false }),
  ]);

  type AuthUserRow = {
    id: string;
    email: string;
    full_name: string;
    phone: string;
    role: string;
    created_at: string;
  };

  const allUsers = (usersData ?? []) as AuthUserRow[];
  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const professors = allUsers.filter((u) => u.role === "professor");

  const formattedAssignments = (assignments ?? []).map((row) => {
    const course = Array.isArray(row.courses) ? row.courses[0] : row.courses;
    const prof = userMap.get(row.professor_id);
    return {
      id: row.id,
      professorName: prof?.full_name ?? "استاد",
      professorEmail: prof?.email ?? "",
      courseTitle: course?.title ?? "درس",
      instructorName: course?.instructor_name ?? "",
      approvalStatus: row.approval_status as "pending" | "approved" | "rejected",
      createdAt: row.created_at,
    };
  });

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader rightSlot={<LogoutButton />} />
      <main id="main-content" className="mx-auto max-w-6xl space-y-6 px-4 pb-20 pt-6 md:px-6">
        <AdminSubNav
          activeTab="professors"
          title="مدیریت اساتید و دروس ارائه‌شده"
          subtitle="مشاهده حساب‌های اساتید، تأیید یا رد درخواست دسترسی اساتید به دروس و مدیریت همکاری علمی."
        />
        <AdminProfessorsClient
          professors={professors.map((p) => ({
            id: p.id,
            fullName: p.full_name,
            email: p.email,
            phone: p.phone,
            createdAt: p.created_at,
          }))}
          initialAssignments={formattedAssignments}
        />
      </main>
    </div>
  );
}
