import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, isAdmin: false };
  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  return { supabase, user, isAdmin: roleRow?.role === "admin" };
}

export async function GET() {
  const { supabase, user, isAdmin } = await requireAdmin();
  if (!user || !isAdmin) {
    return NextResponse.json({ error: "دسترسی فقط برای مدیر سایت مجاز است." }, { status: 403 });
  }

  const [
    usersRes,
    majorsRes,
    semestersRes,
    coursesRes,
    assignmentsRes,
    activityLogsRes,
    accessLogsRes,
    activeSessionsRes,
    auditLogsRes,
  ] = await Promise.all([
    supabase.rpc("admin_list_auth_users"),
    supabase.from("majors").select("id, title"),
    supabase.from("semesters").select("id, major_id, title, term_number"),
    supabase.from("courses").select("id, semester_id, title, instructor_name").order("sort_order"),
    supabase
      .from("professor_courses")
      .select("id, professor_id, course_id, approval_status, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("professor_activity_logs")
      .select("id, actor_id, action_type, target_table, course_id, target_title, created_at")
      .order("created_at", { ascending: false })
      .limit(300),
    supabase
      .from("course_access_logs")
      .select("user_id, access_date, visit_count, duration_seconds, last_seen_at"),
    supabase.from("active_sessions").select("user_id, device_label, updated_at"),
    supabase
      .from("session_audit_logs")
      .select("user_id, event_type, device_label, created_at")
      .order("created_at", { ascending: false })
      .limit(300),
  ]);

  type RawUser = {
    id: string;
    email: string;
    full_name: string;
    phone: string;
    role: string;
    created_at: string;
    last_sign_in_at: string | null;
  };

  const majorMap = new Map((majorsRes.data ?? []).map((m) => [m.id, m]));
  const semMap = new Map((semestersRes.data ?? []).map((s) => [s.id, s]));
  const courses = (coursesRes.data ?? []).map((c) => {
    const sem = semMap.get(c.semester_id);
    const maj = sem ? majorMap.get(sem.major_id) : undefined;
    return {
      id: c.id,
      title: c.title,
      instructorName: c.instructor_name ?? "",
      semesterTitle: sem?.title ?? "—",
      majorTitle: maj?.title ?? "—",
    };
  });
  const courseMap = new Map(courses.map((c) => [c.id, c]));

  const allUsers = (usersRes.data ?? []) as RawUser[];
  const profUsers = allUsers.filter((u) => u.role === "professor");
  const assignments = assignmentsRes.data ?? [];
  const profActions = activityLogsRes.data ?? [];
  const accessLogs = accessLogsRes.data ?? [];
  const sessionMap = new Map((activeSessionsRes.data ?? []).map((s) => [s.user_id, s]));
  const auditLogs = auditLogsRes.data ?? [];

  const professors = profUsers.map((p) => {
    const pCourses = assignments
      .filter((a) => a.professor_id === p.id)
      .map((a) => {
        const c = courseMap.get(a.course_id);
        return {
          assignmentId: a.id,
          courseId: a.course_id,
          courseTitle: c?.title ?? "درس",
          semesterTitle: c?.semesterTitle ?? "—",
          majorTitle: c?.majorTitle ?? "—",
          approvalStatus: a.approval_status as "pending" | "approved" | "rejected",
          createdAt: a.created_at,
        };
      });

    const pActions = profActions
      .filter((act) => act.actor_id === p.id)
      .slice(0, 25)
      .map((act) => ({
        id: act.id,
        actionType: act.action_type as "insert" | "update" | "delete",
        targetTable: act.target_table,
        courseTitle: act.course_id ? (courseMap.get(act.course_id)?.title ?? "—") : "—",
        targetTitle: act.target_title,
        createdAt: act.created_at,
      }));

    const pLogs = accessLogs.filter((l) => l.user_id === p.id);
    const totalSeconds = pLogs.reduce((acc, l) => acc + (l.duration_seconds ?? 0), 0);
    const activeDays = new Set(pLogs.map((l) => l.access_date)).size;
    const lastSeenAt = pLogs.map((l) => l.last_seen_at).sort().at(-1) ?? p.last_sign_in_at;

    const pAudits = auditLogs.filter((a) => a.user_id === p.id);
    const displacedCount = pAudits.filter((a) => a.event_type === "displaced_other_device").length;
    const deleteCount = pActions.filter((a) => a.actionType === "delete").length;
    const riskLevel: "safe" | "watch" | "alert" =
      displacedCount >= 3 || deleteCount >= 10
        ? "alert"
        : displacedCount >= 1 || deleteCount >= 4
          ? "watch"
          : "safe";

    return {
      id: p.id,
      fullName: p.full_name,
      email: p.email,
      phone: p.phone,
      createdAt: p.created_at,
      lastSignInAt: p.last_sign_in_at,
      courses: pCourses,
      actions: pActions,
      activity: {
        totalMinutes: Math.round(totalSeconds / 60),
        activeDays,
        lastSeenAt,
      },
      security: {
        activeDevice: sessionMap.get(p.id)?.device_label ?? null,
        displacedCount,
        deleteCount,
        riskLevel,
      },
    };
  });

  // Also return recent global content actions across all professors/admins
  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const recentGlobalActions = profActions.slice(0, 30).map((act) => ({
    id: act.id,
    actorName: act.actor_id ? (userMap.get(act.actor_id)?.full_name ?? "کاربر") : "سیستم",
    actorRole: act.actor_id ? (userMap.get(act.actor_id)?.role ?? "student") : "system",
    actionType: act.action_type as "insert" | "update" | "delete",
    targetTable: act.target_table,
    courseTitle: act.course_id ? (courseMap.get(act.course_id)?.title ?? "—") : "—",
    targetTitle: act.target_title,
    createdAt: act.created_at,
  }));

  return NextResponse.json(
    { professors, courses, recentGlobalActions },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  const { supabase, user, isAdmin } = await requireAdmin();
  if (!user || !isAdmin) {
    return NextResponse.json({ error: "دسترسی فقط برای مدیر سایت مجاز است." }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(body.action ?? "");

  if (action === "update_assignment" || (!action && body.assignmentId)) {
    const assignmentId = String(body.assignmentId ?? "");
    const status = String(body.status ?? "");
    if (!assignmentId || (status !== "approved" && status !== "rejected")) {
      return NextResponse.json({ error: "اطلاعات ارسالی نامعتبر است." }, { status: 400 });
    }
    const { error } = await supabase
      .from("professor_courses")
      .update({ approval_status: status })
      .eq("id", assignmentId);
    if (error) return NextResponse.json({ error: "خطا در تغییر وضعیت درس استاد." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "assign_course") {
    const professorId = String(body.professorId ?? "");
    const courseId = String(body.courseId ?? "");
    if (!professorId || !courseId) {
      return NextResponse.json({ error: "استاد و درس را انتخاب کنید." }, { status: 400 });
    }
    const { error } = await supabase.from("professor_courses").upsert(
      {
        professor_id: professorId,
        course_id: courseId,
        approval_status: "approved",
      },
      { onConflict: "professor_id,course_id" }
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "force_logout") {
    const targetUserId = String(body.targetUserId ?? "");
    const { error } = await supabase.rpc("admin_force_revoke_session", {
      p_target_user_id: targetUserId,
    });
    if (error) return NextResponse.json({ error: "خطا در قطع نشست." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "عملیات نامعتبر است." }, { status: 400 });
}
