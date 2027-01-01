import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { buildSafeExcelCsv } from "@/lib/export/safe-csv";

const QuerySchema = z.object({
  courseId: z.string().uuid("شناسه درس نامعتبر است."),
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "فرمت ماه میلادی باید YYYY-MM (ماه ۰۱ تا ۱۲) باشد."),
  format: z.enum(["json", "csv"]).default("json"),
});

type MonthlyReportRow = {
  user_id: string;
  full_name: string;
  masked_phone: string;
  active_days: number;
  total_visits: number;
  last_seen_at: string;
};

export async function GET(req: NextRequest) {
  const parsed = QuerySchema.safeParse({
    courseId: req.nextUrl.searchParams.get("courseId")?.trim() ?? "",
    month: req.nextUrl.searchParams.get("month")?.trim() ?? "",
    format: req.nextUrl.searchParams.get("format")?.trim() || "json",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "پارامترهای گزارش نامعتبر هستند." },
      { status: 400 }
    );
  }

  const { courseId, month, format } = parsed.data;
  const [yearNum, monthNum] = month.split("-").map(Number);

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });
  }

  // SQL-aggregated RPC: avoids PostgREST 1000-row cap, enforces professor/admin auth,
  // minimizes PII (masked phone, no email), and logs CSV exports in admin_audit_logs.
  const { data, error } = await supabase.rpc("get_professor_monthly_report", {
    p_course_id: courseId,
    p_year: yearNum,
    p_month: monthNum,
    p_is_export: format === "csv",
  });

  if (error) {
    console.error("[professor/monthly-report] RPC error:", error.code);
    const status = error.message?.includes("FORBIDDEN") ? 403 : 400;
    return NextResponse.json(
      {
        error:
          status === 403
            ? "دسترسی تأییدشده برای گزارش این درس ندارید."
            : "خطا در تهیه گزارش ماهانه.",
      },
      { status }
    );
  }

  const reportRows = (data ?? []) as MonthlyReportRow[];

  if (format === "csv") {
    const csv = buildSafeExcelCsv(
      [
        "نام دانشجو",
        "شماره موبایل (ماسک‌شده)",
        "روزهای حضور در ماه (میلادی - تهران)",
        "مجموع ورودها",
        "آخرین بازدید (تهران)",
      ],
      reportRows.map((r) => [
        r.full_name,
        r.masked_phone,
        r.active_days,
        r.total_visits,
        new Date(r.last_seen_at).toLocaleString("fa-IR", { timeZone: "Asia/Tehran" }),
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
    calendarNote: "گزارش بر اساس ماه میلادی و تاریخ روزانه به وقت تهران (Asia/Tehran) محاسبه شده است.",
    courseId,
    studentCount: reportRows.length,
    totalVisits: reportRows.reduce((acc, r) => acc + (r.total_visits ?? 0), 0),
    rows: reportRows,
  });
}
