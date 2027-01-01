"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

const UuidSchema = z.string().uuid();

export async function requestCourseActivationAction(
  courseId: string,
  studentNote = ""
): Promise<{ ok: boolean; message: string }> {
  if (!UuidSchema.safeParse(courseId).success) {
    return { ok: false, message: "شناسه درس نامعتبر است." };
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "ابتدا وارد حساب کاربری شوید." };
  }

  const { data: existing } = await supabase
    .from("enrollment_requests")
    .select("id")
    .eq("user_id", user.id)
    .eq("course_id", courseId)
    .eq("status", "pending")
    .maybeSingle();

  if (existing) {
    return { ok: true, message: "درخواست فعال‌سازی شما برای این درس قبلاً ثبت شده و در انتظار تأیید مدیر است." };
  }

  const { error } = await supabase.from("enrollment_requests").insert({
    user_id: user.id,
    course_id: courseId,
    status: "pending",
    student_note: studentNote.trim().slice(0, 300),
  });

  if (error) {
    console.error("[catalog] requestCourseActivationAction error:", error.code);
    return { ok: false, message: "ثبت درخواست فعال‌سازی با خطا مواجه شد." };
  }

  revalidatePath("/catalog");
  return {
    ok: true,
    message: "درخواست فعال‌سازی شما ثبت شد. پس از تأیید مدیر، قفل این درس باز می‌شود.",
  };
}
