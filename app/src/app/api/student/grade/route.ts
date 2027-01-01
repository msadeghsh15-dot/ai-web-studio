import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

const GradeRequestSchema = z
  .object({
    questionId: z.string().uuid("شناسه سؤال نامعتبر است."),
    submitted: z.record(z.unknown()),
  })
  .strict();

function mapGradeError(codeOrMsg: string): { status: number; message: string } {
  if (codeOrMsg.includes("RATE_LIMIT_EXCEEDED") || codeOrMsg.includes("ATTEMPT_LIMIT_EXCEEDED")) {
    return {
      status: 429,
      message: "سقف ۵ تلاش در ساعت برای این سؤال پر شده است. کمی بعد دوباره امتحان کنید.",
    };
  }
  if (codeOrMsg.includes("SUBSCRIPTION_REQUIRED")) {
    return { status: 403, message: "برای پاسخ به این سؤال اشتراک فعال درس لازم است." };
  }
  if (codeOrMsg.includes("EMPTY_ANSWER")) {
    return { status: 400, message: "لطفاً پیش از ثبت، پاسخ خود را وارد یا انتخاب کنید." };
  }
  if (
    codeOrMsg.includes("INVALID_BOOLEAN_ANSWER") ||
    codeOrMsg.includes("EMPTY_DESCRIPTIVE_ANSWER") ||
    codeOrMsg.includes("INVALID_PAYLOAD")
  ) {
    return { status: 400, message: "فرمت پاسخ ارسالی معتبر نیست." };
  }
  if (codeOrMsg.includes("UNSUPPORTED_QUESTION_TYPE")) {
    return { status: 400, message: "این نوع سؤال هنوز تصحیح خودکار ندارد." };
  }
  return { status: 400, message: "امکان تصحیح این سؤال در حال حاضر وجود ندارد." };
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  }

  const rawBody = await req.json().catch(() => null);
  const parsed = GradeRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "شناسه سؤال و پاسخ معتبر الزامی است." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase.rpc("grade_student_answer", {
    p_question_id: parsed.data.questionId,
    p_submitted: parsed.data.submitted,
  });

  if (error) {
    console.error("[student/grade] RPC error:", error.code);
    const mapped = mapGradeError(error.message ?? "");
    return NextResponse.json({ error: mapped.message }, { status: mapped.status });
  }

  return NextResponse.json(data);
}
