import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    questionId?: string;
    submitted?: Record<string, unknown>;
  } | null;

  if (!body?.questionId || !body.submitted) {
    return NextResponse.json({ error: "شناسه سؤال و پاسخ الزامی است." }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("grade_student_answer", {
    p_question_id: body.questionId,
    p_submitted: body.submitted,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }

  return NextResponse.json(data);
}
