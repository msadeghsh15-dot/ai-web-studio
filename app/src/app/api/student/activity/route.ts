import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    courseId?: string;
    seconds?: number;
  };

  if (!body.courseId) {
    return NextResponse.json({ error: "Missing courseId" }, { status: 400 });
  }

  const seconds = Math.min(Math.max(Number(body.seconds ?? 60), 5), 300);
  await supabase.rpc("log_student_activity", {
    p_course_id: body.courseId,
    p_seconds: seconds,
  });

  return NextResponse.json({ ok: true });
}
