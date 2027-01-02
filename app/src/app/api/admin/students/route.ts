import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, isAdmin: false };
  }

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
    coursesRes,
    enrollmentsRes,
    requestsRes,
    accessLogsRes,
    activeSessionsRes,
    auditLogsRes,
  ] = await Promise.all([
    supabase.rpc("admin_list_auth_users"),
    supabase.from("courses").select("id, title, instructor_name").eq("status", "published").order("sort_order"),
    supabase
      .from("course_enrollments")
      .select("id, user_id, course_id, starts_at, expires_at, revoked_at, note, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("enrollment_requests")
      .select("id, user_id, course_id, status, student_note, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("course_access_logs")
      .select("user_id, course_id, access_date, visit_count, duration_seconds, last_seen_at"),
    supabase.from("active_sessions").select("user_id, device_label, updated_at"),
    supabase
      .from("session_audit_logs")
      .select("user_id, event_type, device_label, created_at")
      .order("created_at", { ascending: false })
      .limit(400),
  ]);

  if (usersRes.error) {
    return NextResponse.json(
      { error: "خطا در دریافت لیست کاربران از دیتابیس." },
      { status: 500 }
    );
  }

  const courses = coursesRes.data ?? [];
  const courseMap = new Map(courses.map((c) => [c.id, c]));

  const enrollments = enrollmentsRes.data ?? [];
  const requests = requestsRes.data ?? [];
  const accessLogs = accessLogsRes.data ?? [];
  const activeSessions = activeSessionsRes.data ?? [];
  const auditLogs = auditLogsRes.data ?? [];

  const sessionMap = new Map(activeSessions.map((s) => [s.user_id, s]));
  const now = Date.now();

  type RawUser = {
    id: string;
    email: string;
    full_name: string;
    phone: string;
    role: string;
    created_at: string;
    last_sign_in_at: string | null;
    email_confirmed_at: string | null;
  };

  const students = ((usersRes.data ?? []) as RawUser[]).map((u) => {
    const userEnrollments = enrollments
      .filter((e) => e.user_id === u.id)
      .map((e) => {
        const course = courseMap.get(e.course_id);
        const expiresMs = new Date(e.expires_at).getTime();
        const startsMs = new Date(e.starts_at).getTime();
        const isActive = !e.revoked_at && startsMs <= now && now < expiresMs;
        const daysRemaining = isActive
          ? Math.max(0, Math.ceil((expiresMs - now) / (1000 * 60 * 60 * 24)))
          : 0;
        return {
          id: e.id,
          courseId: e.course_id,
          courseTitle: course?.title ?? "درس حذف‌شده",
          instructorName: course?.instructor_name ?? "",
          startsAt: e.starts_at,
          expiresAt: e.expires_at,
          revokedAt: e.revoked_at,
          note: e.note ?? "",
          isActive,
          daysRemaining,
        };
      });

    const userRequests = requests
      .filter((r) => r.user_id === u.id)
      .map((r) => {
        const course = courseMap.get(r.course_id);
        return {
          id: r.id,
          courseId: r.course_id,
          courseTitle: course?.title ?? "درس نامشخص",
          status: r.status as "pending" | "approved" | "rejected",
          studentNote: r.student_note ?? "",
          createdAt: r.created_at,
        };
      });

    const userLogs = accessLogs.filter((l) => l.user_id === u.id);
    const totalSeconds = userLogs.reduce((acc, l) => acc + (l.duration_seconds ?? 0), 0);
    const totalVisits = userLogs.reduce((acc, l) => acc + (l.visit_count ?? 0), 0);
    const activeDays = new Set(userLogs.map((l) => l.access_date)).size;
    const lastSeenAt =
      userLogs
        .map((l) => l.last_seen_at)
        .sort()
        .at(-1) ?? u.last_sign_in_at;

    const userAudits = auditLogs.filter((a) => a.user_id === u.id);
    const displacedCount = userAudits.filter(
      (a) => a.event_type === "displaced_other_device"
    ).length;
    const activeSession = sessionMap.get(u.id);

    const riskLevel: "safe" | "watch" | "alert" =
      displacedCount >= 3 ? "alert" : displacedCount >= 1 ? "watch" : "safe";

    return {
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      createdAt: u.created_at,
      lastSignInAt: u.last_sign_in_at,
      emailConfirmed: Boolean(u.email_confirmed_at),
      enrollments: userEnrollments,
      requests: userRequests,
      activity: {
        totalMinutes: Math.round(totalSeconds / 60),
        totalVisits,
        activeDays,
        lastSeenAt,
      },
      security: {
        activeDevice: activeSession?.device_label ?? null,
        activeSessionUpdatedAt: activeSession?.updated_at ?? null,
        displacedCount,
        riskLevel,
        recentEvents: userAudits.slice(0, 6).map((a) => ({
          eventType: a.event_type,
          deviceLabel: a.device_label ?? "",
          createdAt: a.created_at,
        })),
      },
    };
  });

  return NextResponse.json(
    { students, courses },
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

  if (action === "grant_enrollment") {
    const userId = String(body.userId ?? "");
    const courseId = String(body.courseId ?? "");
    const durationDays = Math.min(Math.max(Number(body.durationDays ?? 120), 1), 730);
    const note = String(body.note ?? "").slice(0, 300);

    if (!userId || !courseId) {
      return NextResponse.json({ error: "دانشجو و درس باید انتخاب شوند." }, { status: 400 });
    }

    const startsAt = new Date();
    const expiresAt = new Date(startsAt.getTime() + durationDays * 24 * 60 * 60 * 1000);

    const { error } = await supabase.from("course_enrollments").upsert(
      {
        user_id: userId,
        course_id: courseId,
        starts_at: startsAt.toISOString(),
        expires_at: expiresAt.toISOString(),
        revoked_at: null,
        activated_by: user.id,
        note,
      },
      { onConflict: "user_id,course_id" }
    );

    if (error) {
      return NextResponse.json({ error: "خطا در فعال‌سازی اشتراک." }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "extend_enrollment") {
    const enrollmentId = String(body.enrollmentId ?? "");
    const extraDays = Math.min(Math.max(Number(body.extraDays ?? 30), 1), 365);

    const { data: existing } = await supabase
      .from("course_enrollments")
      .select("expires_at")
      .eq("id", enrollmentId)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: "اشتراک یافت نشد." }, { status: 404 });
    }

    const baseTime = Math.max(Date.now(), new Date(existing.expires_at).getTime());
    const nextExpires = new Date(baseTime + extraDays * 24 * 60 * 60 * 1000);

    const { error } = await supabase
      .from("course_enrollments")
      .update({ expires_at: nextExpires.toISOString(), revoked_at: null })
      .eq("id", enrollmentId);

    if (error) {
      return NextResponse.json({ error: "خطا در تمدید اشتراک." }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "revoke_enrollment") {
    const enrollmentId = String(body.enrollmentId ?? "");
    const { error } = await supabase
      .from("course_enrollments")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", enrollmentId);

    if (error) {
      return NextResponse.json({ error: "خطا در لغو اشتراک." }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "handle_request") {
    const requestId = String(body.requestId ?? "");
    const decision = String(body.decision ?? "");
    const durationDays = Math.min(Math.max(Number(body.durationDays ?? 120), 1), 730);

    if (decision !== "approved" && decision !== "rejected") {
      return NextResponse.json({ error: "تصمیم نامعتبر است." }, { status: 400 });
    }

    const { data: reqRow } = await supabase
      .from("enrollment_requests")
      .select("id, user_id, course_id")
      .eq("id", requestId)
      .maybeSingle();

    if (!reqRow) {
      return NextResponse.json({ error: "درخواست اشتراک یافت نشد." }, { status: 404 });
    }

    const { error: updErr } = await supabase
      .from("enrollment_requests")
      .update({ status: decision })
      .eq("id", requestId);

    if (updErr) {
      return NextResponse.json({ error: "خطا در به‌روزرسانی وضعیت درخواست." }, { status: 500 });
    }

    if (decision === "approved") {
      const startsAt = new Date();
      const expiresAt = new Date(startsAt.getTime() + durationDays * 24 * 60 * 60 * 1000);
      await supabase.from("course_enrollments").upsert(
        {
          user_id: reqRow.user_id,
          course_id: reqRow.course_id,
          starts_at: startsAt.toISOString(),
          expires_at: expiresAt.toISOString(),
          revoked_at: null,
          activated_by: user.id,
          note: "تأییدشده از درخواست اشتراک",
        },
        { onConflict: "user_id,course_id" }
      );
    }

    return NextResponse.json({ ok: true });
  }

  if (action === "force_logout") {
    const targetUserId = String(body.targetUserId ?? "");
    if (!targetUserId) {
      return NextResponse.json({ error: "شناسه کاربر نامعتبر است." }, { status: 400 });
    }

    const { error } = await supabase.rpc("admin_force_revoke_session", {
      p_target_user_id: targetUserId,
    });

    if (error) {
      return NextResponse.json({ error: "خطا در قطع نشست کاربر." }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "عملیات نامعتبر است." }, { status: 400 });
}
