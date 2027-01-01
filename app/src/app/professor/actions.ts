"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

export type ProfessorActionState = {
  ok: boolean;
  message: string;
};

const UuidSchema = z.string().uuid();
const AllowedQTypeSchema = z.enum(["mcq", "true_false", "fill_blank", "descriptive"]);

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
      .select("id")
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
  }

  return {
    ok: true as const,
    supabase,
    userId: user.id,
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

  if (
    !UuidSchema.safeParse(courseId).success ||
    !UuidSchema.safeParse(chapterId).success ||
    title.length < 2 ||
    contentMd.length < 5 ||
    sourceRef.length < 3
  ) {
    return {
      ok: false,
      message: "درس، فصل، عنوان، متن و محل دقیق منبع (source_ref) همگی الزامی هستند.",
    };
  }

  const guard = await requireApprovedProfessorForCourse(courseId);
  if (!guard.ok) return { ok: false, message: guard.message };

  // Verify chapter belongs to the selected course
  const { data: chapterRow } = await guard.supabase
    .from("chapters")
    .select("id")
    .eq("id", chapterId)
    .eq("course_id", courseId)
    .maybeSingle();

  if (!chapterRow) {
    return { ok: false, message: "فصل انتخاب‌شده متعلق به این درس نیست." };
  }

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

  if (error) {
    console.error("[professor] addSection error:", error.code);
    return { ok: false, message: "ثبت بخش مطالعه با خطا مواجه شد." };
  }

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
  const qTypeRaw = String(formData.get("q_type") ?? "mcq").trim();
  const prompt = String(formData.get("prompt") ?? "").trim();
  const sourceRef = String(formData.get("source_ref") ?? "").trim();
  const explanation = String(formData.get("explanation") ?? "").trim();
  const correctAnswer = String(formData.get("correct_answer") ?? "").trim();
  const optionsRaw = String(formData.get("options_raw") ?? "").trim();
  const isImportant = formData.get("is_important") === "on";
  const isUncertain = formData.get("is_uncertain") === "on";

  const qTypeParsed = AllowedQTypeSchema.safeParse(qTypeRaw);
  if (
    !UuidSchema.safeParse(courseId).success ||
    !UuidSchema.safeParse(chapterId).success ||
    !qTypeParsed.success ||
    prompt.length < 3 ||
    sourceRef.length < 3 ||
    !correctAnswer
  ) {
    return {
      ok: false,
      message: "درس، فصل، نوع سؤال معتبر، صورت سؤال، پاسخ صحیح و محل منبع (source_ref) الزامی هستند.",
    };
  }

  const qType = qTypeParsed.data;
  const guard = await requireApprovedProfessorForCourse(courseId);
  if (!guard.ok) return { ok: false, message: guard.message };

  const promptPayload: Record<string, unknown> = {};
  let correctPayload: Record<string, unknown> = { answer: correctAnswer };

  if (qType === "mcq") {
    const lines = optionsRaw
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      return { ok: false, message: "برای سؤال چهارگزینه‌ای حداقل ۲ گزینه (هر گزینه در یک خط) وارد کنید." };
    }
    const options = lines.map((text, idx) => ({
      id: String.fromCharCode(97 + idx),
      text,
    }));
    const normalizedKey = correctAnswer.toLowerCase();
    if (!options.some((o) => o.id === normalizedKey)) {
      return {
        ok: false,
        message: `پاسخ صحیح باید یکی از شناسه‌های گزینه (${options.map((o) => o.id).join("، ")}) باشد.`,
      };
    }
    promptPayload.options = options;
    correctPayload = { correct_option_id: normalizedKey };
  } else if (qType === "true_false") {
    const norm = correctAnswer.toLowerCase();
    if (norm !== "true" && norm !== "false") {
      return { ok: false, message: "در سؤال درست/غلط پاسخ صحیح باید دقیقاً true یا false باشد." };
    }
    correctPayload = { answer: norm === "true" };
  } else if (qType === "descriptive") {
    correctPayload = { model_answer: correctAnswer };
  }

  const { error } = await guard.supabase.rpc("create_professor_question_atomic", {
    p_course_id: courseId,
    p_chapter_id: chapterId,
    p_q_type: qType,
    p_prompt: prompt,
    p_prompt_payload: promptPayload,
    p_correct_payload: correctPayload,
    p_explanation: explanation,
    p_source_ref: sourceRef,
    p_is_important: isImportant,
    p_is_uncertain: isUncertain,
  });

  if (error) {
    console.error("[professor] create_professor_question_atomic error:", error.code);
    if (error.message?.includes("CHAPTER_COURSE_MISMATCH")) {
      return { ok: false, message: "فصل انتخاب‌شده متعلق به این درس نیست." };
    }
    return { ok: false, message: "ثبت سؤال با خطا مواجه شد." };
  }

  revalidatePath("/professor");
  return {
    ok: true,
    message: "سؤال و کلید پاسخ به‌صورت اتمیک در حالت «پیش‌نویس» ثبت شدند و پس از تأیید مدیر منتشر می‌شوند.",
  };
}
