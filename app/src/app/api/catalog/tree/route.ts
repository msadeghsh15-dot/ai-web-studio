import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Public read-only catalog tree endpoint (published majors -> semesters -> courses + instructor_name)
 * Powers the 4-panel cascading sliding drawer (Main Menu -> Major -> Term -> Course) from any page.
 */
export async function GET() {
  try {
    const supabase = await createServerSupabase();
    const [majorsRes, semestersRes, coursesRes] = await Promise.all([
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
        .select("id, semester_id, title, instructor_name")
        .eq("status", "published")
        .order("sort_order"),
    ]);

    if (majorsRes.error || semestersRes.error || coursesRes.error) {
      return NextResponse.json(
        { error: "خطا در دریافت فهرست رشته‌ها و دروس از سرور." },
        { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    return NextResponse.json(
      {
        majors: majorsRes.data ?? [],
        semesters: semestersRes.data ?? [],
        courses: (coursesRes.data ?? []).map((c) => ({
          ...c,
          instructor_name: c.instructor_name ?? "",
        })),
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      { error: "ارتباط با سرور برقرار نشد." },
      { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
