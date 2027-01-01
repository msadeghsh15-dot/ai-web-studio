import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { buildSafeExcelCsv } from "@/lib/export/safe-csv";

export async function GET(req: NextRequest) {
  const courseId = req.nextUrl.searchParams.get("courseId")?.trim() ?? "";
  const month = req.nextUrl.searchParams.get("month")?.trim() ?? "";
  const format = req.nextUrl.searchParams.get("format")?.trim() ?? "json";

  if (!courseId || !/^\d{4}-\d{2}$/.test(month)) {
    return NextResponse.json(
      { error: "پارامترهای courseId و month (با فرمت YYYY-MM) الزامی هستند." },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRow?.role !== "professor" && roleRow?.role !== "admin") {
    return NextResponse.json({ error: "دسترسی فقط برای استاد یا مدیر مجاز است." }, { status: 403 });
  }

  if (roleRow.role === "professor") {
    const { data: assignment } = await supabase
      .from("professor_courses")
      .select("id")
      .eq("professor_id", user.id)
      .eq("course_id", courseId)
      .eq("approval_status", "approved")
      .maybeSingle();

    if (!assignment) {
      return NextResponse.json({ error: "دسترسی تأییدشده برای این درس ندارید." }, { status: 403 });
    }
  }

  const [yearNum, monthNum] = month.split("-").map(Number);
  const startDate = `${month}-01`;
  const nextMonthDate = new Date(Date.UTC(yearNum, monthNum, 1))
    .toISOString()
    .slice(0, 10);

  const { data: logs, error } = await supabase
    .from("course_access_logs")
    .select("user_id, access_date, visit_count, last_seen_at")
    .eq("course_id", courseId)
    .gte("access_date", startDate)
    .lt("access_date", nextMonthDate);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const byStudent = new Map<
    string,
    { activeDays: number; totalVisits: number; lastSeenAt: string }
  >();

  for (const row of logs ?? []) {
    const prev = byStudent.get(row.user_id) ?? {
      activeDays: 0,
      totalVisits: 0,
      lastSeenAt: row.last_seen_at,
    };
    prev.activeDays += 1;
    prev.totalVisits += row.visit_count ?? 1;
    if (row.last_seen_at > prev.lastSeenAt) {
      prev.lastSeenAt = row.last_seen_at;
    }
    byStudent.set(row.user_id, prev);
  }

  const studentIds = Array.from(byStudent.keys());
  let profilesMap = new Map<string, { full_name: string; phone: string; email: string }>();

  if (studentIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, phone, email")
      .in("id", studentIds);

    for (const p of profiles ?? []) {
      profilesMap.set(p.id, {
        full_name: p.full_name,
        phone: p.phone,
        email: p.email,
      });
    }
  }

  const reportRows = studentIds.map((uid) => {
    const stats = byStudent.get(uid)!;
    const profile = profilesMap.get(uid);
    return {
      user_id: uid,
      full_name: profile?.full_name ?? "نامشخص",
      phone: profile?.phone ?? "-",
      email: profile?.email ?? "-",
      active_days: stats.activeDays,
      total_visits: stats.totalVisits,
      last_seen_at: stats.lastSeenAt,
    };
  });

  if (format === "csv") {
    const csv = buildSafeExcelCsv(
      ["نام دانشجو", "شماره موبایل", "ایمیل", "روزهای حضور در ماه", "مجموع ورودها", "آخرین بازدید (UTC)"],
      reportRows.map((r) => [
        r.full_name,
        r.phone,
        r.email,
        r.active_days,
        r.total_visits,
        r.last_seen_at,
      ])
    );

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="monthly-report-${month}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json({
    month,
    courseId,
    studentCount: reportRows.length,
    totalVisits: reportRows.reduce((acc, r) => acc + r.total_visits, 0),
    rows: reportRows,
  });
}
