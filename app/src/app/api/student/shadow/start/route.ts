import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

const StartShadowSchema = z
  .object({
    courseId: z.string().uuid(),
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
  const parsed = StartShadowSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "شناسه درس نامعتبر است." }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("start_shadow_battle_session", {
    p_course_id: parsed.data.courseId,
  });

  if (error) {
    console.error("[student/shadow/start] RPC error:", error.code);
    const msg = error.message?.includes("STUDENT_ROLE_REQUIRED")
      ? "مسابقه حریف سایه فقط برای حساب دانشجویان فعال است."
      : error.message?.includes("NO_SHADOW_QUESTIONS_AVAILABLE")
        ? "هنوز سؤال قابل تصحیح خودکاری برای این درس منتشر نشده است."
        : "شروع دور حریف سایه با خطا مواجه شد.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  return NextResponse.json(data);
}
