"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";

export type ProfessorActionState = {
  ok: boolean;
  message: string;
};

async function requireApprovedProfessorForCourse(courseId: string) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false as const, message: "ابتدا وارد پنل اساتید شوید." };
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRow?.role !== "professor" && roleRow?.role !== "admin") {
    return { ok: false as const, message: "این عملیات فقط برای اساتید مجاز است." };
  }

  if (roleRow.role === "professor") {
    const { data: assignment } = await supabase
      .from("professor_courses")
      .select("id, approval_status, can_auto_publish")
      .eq("professor_id", user.id)
      .eq("course_id", courseId)
      .eq("approval_status", "approved")
      .maybeSingle();

    if (!assignment) {
      return {
        ok: false as const,
        message: "شما هنوز دسترسی تأییدشده برای این درس ندارید.",
      };
    }

    return {
      ok: true as const,
      supabase,
      userId: user.id,
      canAutoPublish: Boolean(assignment.can_auto_publish),
    };
  }

  return {
    ok: true as const,
    supabase,
    userId: user.id,
    canAutoPublish: false,
  };
}

export async function professorAddSectionAction(
  formData: FormData
): Promise<ProfessorActionState> {
  const courseId = String(formData.get("course_id") ?? "").trim();
  const chapterId = String(formData.get("chapter_id") ?? "").trim();
  const sectionType = String(formData.get("section_type") ?? "درس‌نامه").trim();
  const title = String(formData.get("title") ?? "").trim();
  const contentMd = String(formData.get("content_md") ?? "").trim();
  const sourceRef = String(formData.get("source_ref") ?? "").trim();
  const isUncertain = formData.get("is_uncertain") === "on";
  const uncertainNote = String(formData.get("uncertain_note") ?? "").trim();

  if (!courseId || !chapterId || title.length < 2 || contentMd.length < 5 || sourceRef.length < 3) {
    return {
      ok: false,
      message: "درس، فصل، عنوان، متن و محل دقیق منبع (source_ref) همگی الزامی هستند.",
    };
  }

  const guard = await requireApprovedProfessorForCourse(courseId);
  if (!guard.ok) return { ok: false, message: guard.message };

  const { error } = await guard.supabase.from("study_sections").insert({
    course_id: courseId,
    chapter_id: chapterId,
    section_type: sectionType,
    title,
    content_md: contentMd,
    source_ref: sourceRef,
    is_uncertain: isUncertain,
    uncertain_note: uncertainNote,
    status: "draft",
    created_by: guard.userId,
  });

  if (error) return { ok: false, message: `خطا در ثبت بخش مطالعه: ${error.message}` };

  revalidatePath("/professor");
  return {
    ok: true,
    message: "بخش مطالعه با موفقیت در حالت «پیش‌نویس» ثبت و برای تأیید مدیر ارسال شد.",
  };
}

export async function professorAddQuestionAction(
  formData: FormData
): Promise<ProfessorActionState> {
  const courseId = String(formData.get("course_id") ?? "").trim();
  const chapterId = String(formData.get("chapter_id") ?? "").trim();
  const qType = String(formData.get("q_type") ?? "mcq").trim();
  const prompt = String(formData.get("prompt") ?? "").trim();
  const sourceRef = String(formData.get("source_ref") ?? "").trim();
  const explanation = String(formData.get("explanation") ?? "").trim();
  const correctAnswer = String(formData.get("correct_answer") ?? "").trim();
  const optionsRaw = String(formData.get("options_raw") ?? "").trim();
  const isImportant = formData.get("is_important") === "on";
  const isUncertain = formData.get("is_uncertain") === "on";

  if (!courseId || !chapterId || prompt.length < 3 || sourceRef.length < 3 || !correctAnswer) {
    return {
      ok: false,
      message: "درس، فصل، صورت سؤال، پاسخ صحیح و محل منبع (source_ref) الزامی هستند.",
    };
  }

  const guard = await requireApprovedProfessorForCourse(courseId);
  if (!guard.ok) return { ok: false, message: guard.message };

  const promptPayload: Record<string, unknown> = {};
  if (qType === "mcq" && optionsRaw) {
    const lines = optionsRaw
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    promptPayload.options = lines.map((text, idx) => ({
      id: String.fromCharCode(97 + idx),
      text,
    }));
  }

  const { data: insertedPrompt, error: promptErr } = await guard.supabase
    .from("question_prompts")
    .insert({
      course_id: courseId,
      chapter_id: chapterId,
      q_type: qType,
      prompt,
      prompt_payload: promptPayload,
      is_important: isImportant,
      source_ref: sourceRef,
      is_uncertain: isUncertain,
      status: "draft",
      created_by: guard.userId,
    })
    .select("id")
    .single();

  if (promptErr || !insertedPrompt) {
    return { ok: false, message: `خطا در ثبت صورت سؤال: ${promptErr?.message}` };
  }

  const { error: keyErr } = await guard.supabase.from("question_keys").insert({
    question_id: insertedPrompt.id,
    correct_payload: { answer: correctAnswer },
    explanation,
  });

  if (keyErr) {
    return { ok: false, message: `خطا در ثبت کلید پاسخ: ${keyErr.message}` };
  }

  revalidatePath("/professor");
  return {
    ok: true,
    message: "سؤال و کلید پاسخ جداگانه در حالت «پیش‌نویس» ثبت شدند و پس از تأیید مدیر منتشر می‌شوند.",
  };
}
