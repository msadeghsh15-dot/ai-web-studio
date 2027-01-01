import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

const SubmitShadowSchema = z
  .object({
    courseId: z.string().uuid(),
    questionIds: z.array(z.string().uuid()).min(1).max(100),
    correctCount: z.number().int().min(0).max(100),
    totalCount: z.number().int().min(1).max(100),
  })
  .strict();

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = SubmitShadowSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "اطلاعات ثبت نتیجه مسابقه نامعتبر است." }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("record_shadow_battle_attempt", {
    p_course_id: parsed.data.courseId,
    p_question_ids: parsed.data.questionIds,
    p_correct_count: parsed.data.correctCount,
    p_total_count: parsed.data.totalCount,
  });

  if (error) {
    console.error("[student/shadow/submit] RPC error:", error.code);
    return NextResponse.json({ error: "ثبت رکورد مسابقه با خطا مواجه شد." }, { status: 400 });
  }

  return NextResponse.json(data);
}
