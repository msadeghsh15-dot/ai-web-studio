import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { calculateSm2 } from "@/lib/study/sm2";

const ReviewSchema = z
  .object({
    flashcardId: z.string().uuid(),
    quality: z.union([
      z.literal(0),
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
      z.literal(5),
    ]),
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

  const rawBody = await req.json().catch(() => null);
  const parsed = ReviewSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "اطلاعات مرور فلش‌کارت نامعتبر است." }, { status: 400 });
  }

  // Read existing student SM-2 state so repetitions & interval actually advance
  const { data: existing } = await supabase
    .from("flashcard_reviews")
    .select("repetitions, interval_days, ease_factor")
    .eq("user_id", user.id)
    .eq("flashcard_id", parsed.data.flashcardId)
    .maybeSingle();

  const prevReps = existing?.repetitions ?? 0;
  const prevInterval = existing?.interval_days ?? 0;
  const prevEase = existing?.ease_factor ? Number(existing.ease_factor) : 2.5;

  const next = calculateSm2(parsed.data.quality, prevReps, prevInterval, prevEase);

  const { error } = await supabase.rpc("upsert_flashcard_review", {
    p_flashcard_id: parsed.data.flashcardId,
    p_ease_factor: next.easeFactor,
    p_interval_days: next.intervalDays,
    p_repetitions: next.repetitions,
    p_next_review_at: next.nextReviewAt,
  });

  if (error) {
    console.error("[flashcards/review] RPC error:", error.code);
    return NextResponse.json(
      { error: "ذخیره وضعیت مرور فلش‌کارت با خطا مواجه شد." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    flashcardId: parsed.data.flashcardId,
    ...next,
  });
}
