import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

const FinishShadowSchema = z
  .object({
    sessionId: z.string().uuid(),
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
  const parsed = FinishShadowSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "شناسه نشست مسابقه نامعتبر است." }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("finish_shadow_battle_session", {
    p_session_id: parsed.data.sessionId,
  });

  if (error) {
    console.error("[student/shadow/submit] RPC error:", error.code);
    const msg = error.message?.includes("SHADOW_COOLDOWN_ACTIVE")
      ? "لطفاً ۲ دقیقه پیش از ثبت دور بعدی حریف سایه صبر کنید."
      : error.message?.includes("STUDENT_ROLE_REQUIRED")
        ? "ثبت رکورد کلاس فقط برای حساب دانشجویان فعال است."
        : error.message?.includes("SHADOW_SESSION_EXPIRED")
          ? "زمان این دور مسابقه به پایان رسیده است؛ دور جدید شروع کنید."
          : "ثبت رکورد مسابقه با خطا مواجه شد.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  return NextResponse.json(data);
}
