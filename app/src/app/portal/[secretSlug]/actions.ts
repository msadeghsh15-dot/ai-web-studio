"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logAdminAudit, requireAdminAal2 } from "@/lib/auth/admin-guard";
import { BulkImportBatchSchema } from "@/lib/schemas/bulk-import";

export type ActionState = {
  ok: boolean;
  message: string;
  data?: Record<string, unknown>;
};

function slugifySafe(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || `item-${Date.now()}`;
}

export async function createMajorAction(formData: FormData): Promise<ActionState> {
  const guard = await requireAdminAal2();
  if (!guard.ok) return { ok: false, message: guard.message };

  const title = String(formData.get("title") ?? "").trim();
  const slug = slugifySafe(String(formData.get("slug") ?? title));
  const hairlineFigure = String(formData.get("hairline_figure") ?? "terrain").trim();

  if (title.length < 2) {
    return { ok: false, message: "عنوان رشته باید حداقل ۲ حرف باشد." };
  }

  const { data, error } = await guard.supabase
    .from("majors")
    .insert({
      title,
      slug,
      hairline_figure: hairlineFigure,
      status: "draft",
    })
    .select("id")
    .single();

  if (error) return { ok: false, message: `خطا در ثبت رشته: ${error.message}` };

  await logAdminAudit(guard.supabase, guard.userId, "create_major", "majors", data.id, {
    title,
    slug,
  });
  revalidatePath("/", "layout");
  return { ok: true, message: `رشته «${title}» به صورت پیش‌نویس ثبت شد.` };
}

export async function createSemesterAction(formData: FormData): Promise<ActionState> {
  const guard = await requireAdminAal2();
  if (!guard.ok) return { ok: false, message: guard.message };

  const majorId = String(formData.get("major_id") ?? "").trim();
  const termNumber = Number(formData.get("term_number") ?? 1);
  const title = String(formData.get("title") ?? "").trim();

  if (!majorId || title.length < 2 || !Number.isInteger(termNumber) || termNumber < 1 || termNumber > 16) {
    return { ok: false, message: "رشته، عنوان ترم و شماره ترم (۱ تا ۱۶) را درست وارد کنید." };
  }

  const { data, error } = await guard.supabase
    .from("semesters")
    .insert({
      major_id: majorId,
      term_number: termNumber,
      title,
      status: "draft",
    })
    .select("id")
    .single();

  if (error) return { ok: false, message: `خطا در ثبت ترم: ${error.message}` };

  await logAdminAudit(guard.supabase, guard.userId, "create_semester", "semesters", data.id, {
    majorId,
    termNumber,
    title,
  });
  revalidatePath("/", "layout");
  return { ok: true, message: `ترم «${title}» ثبت شد.` };
}

export async function createCourseAction(formData: FormData): Promise<ActionState> {
  const guard = await requireAdminAal2();
  if (!guard.ok) return { ok: false, message: guard.message };

  const semesterId = String(formData.get("semester_id") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const slug = slugifySafe(String(formData.get("slug") ?? title));
  const description = String(formData.get("description") ?? "").trim();
  const priceLabel = String(formData.get("price_label") ?? "").trim();
  const rawSections = String(formData.get("section_types") ?? "درس‌نامه,نکات کلیدی,مثال حل‌شده");
  const sectionTypes = rawSections
    .split(/[،,]/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (!semesterId || title.length < 2) {
    return { ok: false, message: "ترم و نام درس الزامی است." };
  }

  const { data, error } = await guard.supabase
    .from("courses")
    .insert({
      semester_id: semesterId,
      title,
      slug,
      description,
      price_label: priceLabel,
      section_types: sectionTypes.length ? sectionTypes : ["درس‌نامه", "نکات کلیدی"],
      status: "draft",
    })
    .select("id")
    .single();

  if (error) return { ok: false, message: `خطا در ثبت درس: ${error.message}` };

  await logAdminAudit(guard.supabase, guard.userId, "create_course", "courses", data.id, {
    title,
    slug,
  });
  revalidatePath("/", "layout");
  return { ok: true, message: `درس «${title}» به صورت پیش‌نویس اضافه شد.` };
}

export async function createChapterAction(formData: FormData): Promise<ActionState> {
  const guard = await requireAdminAal2();
  if (!guard.ok) return { ok: false, message: guard.message };

  const courseId = String(formData.get("course_id") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const previewSummary = String(formData.get("preview_summary") ?? "").trim();
  const slug = slugifySafe(title);

  if (!courseId || title.length < 2) {
    return { ok: false, message: "درس و عنوان فصل الزامی است." };
  }

  const { data, error } = await guard.supabase
    .from("chapters")
    .insert({
      course_id: courseId,
      slug,
      title,
      preview_summary: previewSummary,
      status: "draft",
    })
    .select("id")
    .single();

  if (error) return { ok: false, message: `خطا در ثبت فصل: ${error.message}` };

  await logAdminAudit(guard.supabase, guard.userId, "create_chapter", "chapters", data.id, {
    courseId,
    title,
  });
  revalidatePath("/", "layout");
  return { ok: true, message: `فصل «${title}» اضافه شد.` };
}

const PublishTableSchema = z.enum([
  "majors",
  "semesters",
  "courses",
  "chapters",
  "study_sections",
  "question_prompts",
  "flashcards",
  "exam_night_items",
]);

export async function setPublishStatusAction(
  table: string,
  id: string,
  nextStatus: "draft" | "published",
  clearUncertain = false
): Promise<ActionState> {
  const guard = await requireAdminAal2();
  if (!guard.ok) return { ok: false, message: guard.message };

  const parsedTable = PublishTableSchema.safeParse(table);
  if (!parsedTable.success) return { ok: false, message: "جدول نامعتبر است." };

  const payload: Record<string, unknown> = { status: nextStatus };
  if (
    clearUncertain &&
    ["study_sections", "question_prompts", "flashcards", "exam_night_items"].includes(
      parsedTable.data
    )
  ) {
    payload.is_uncertain = false;
  }

  const { error } = await guard.supabase
    .from(parsedTable.data)
    .update(payload)
    .eq("id", id);

  if (error) return { ok: false, message: `خطا در تغییر وضعیت: ${error.message}` };

  await logAdminAudit(
    guard.supabase,
    guard.userId,
    `set_status_${nextStatus}`,
    parsedTable.data,
    id,
    { clearUncertain }
  );
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: nextStatus === "published" ? "مورد تأیید و منتشر شد." : "مورد به حالت پیش‌نویس برگشت.",
  };
}

export async function grantEnrollmentAction(formData: FormData): Promise<ActionState> {
  const guard = await requireAdminAal2();
  if (!guard.ok) return { ok: false, message: guard.message };

  const identifier = String(formData.get("student_identifier") ?? "").trim();
  const courseId = String(formData.get("course_id") ?? "").trim();
  const startsAtRaw = String(formData.get("starts_at") ?? "").trim();
  const expiresAtRaw = String(formData.get("expires_at") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();

  if (!identifier || !courseId || !expiresAtRaw) {
    return { ok: false, message: "شماره/ایمیل دانشجو، درس و تاریخ پایان اشتراک الزامی است." };
  }

  const startsAt = startsAtRaw ? new Date(startsAtRaw) : new Date();
  const expiresAt = new Date(expiresAtRaw);
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(expiresAt.getTime()) || expiresAt <= startsAt) {
    return { ok: false, message: "تاریخ پایان اشتراک باید بعد از تاریخ شروع باشد." };
  }

  const { data: profile } = await guard.supabase
    .from("profiles")
    .select("id, full_name")
    .or(`phone.eq.${identifier},email.eq.${identifier}`)
    .maybeSingle();

  if (!profile) {
    return { ok: false, message: "دانشجویی با این شماره یا ایمیل پیدا نشد." };
  }

  const { data, error } = await guard.supabase
    .from("enrollments")
    .insert({
      user_id: profile.id,
      course_id: courseId,
      starts_at: startsAt.toISOString(),
      expires_at: expiresAt.toISOString(),
      activated_by: guard.userId,
      note,
    })
    .select("id")
    .single();

  if (error) return { ok: false, message: `خطا در فعال‌سازی اشتراک: ${error.message}` };

  await guard.supabase
    .from("enrollment_requests")
    .update({ status: "approved" })
    .eq("user_id", profile.id)
    .eq("course_id", courseId)
    .eq("status", "pending");

  await logAdminAudit(guard.supabase, guard.userId, "grant_enrollment", "enrollments", data.id, {
    studentId: profile.id,
    courseId,
    startsAt: startsAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
  });
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: `اشتراک درس برای «${profile.full_name}» تا تاریخ ${expiresAt.toLocaleDateString("fa-IR")} فعال شد.`,
  };
}

export async function revokeEnrollmentAction(enrollmentId: string): Promise<ActionState> {
  const guard = await requireAdminAal2();
  if (!guard.ok) return { ok: false, message: guard.message };

  const { error } = await guard.supabase
    .from("enrollments")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", enrollmentId);

  if (error) return { ok: false, message: `خطا در لغو اشتراک: ${error.message}` };

  await logAdminAudit(guard.supabase, guard.userId, "revoke_enrollment", "enrollments", enrollmentId);
  revalidatePath("/", "layout");
  return { ok: true, message: "اشتراک با موفقیت لغو شد." };
}

export async function generateProfessorInviteAction(formData: FormData): Promise<ActionState> {
  const guard = await requireAdminAal2();
  if (!guard.ok) return { ok: false, message: guard.message };

  const professorLabel = String(formData.get("professor_label") ?? "").trim();
  const boundEmail = String(formData.get("bound_email") ?? "").trim() || null;
  const boundPhone = String(formData.get("bound_phone") ?? "").trim() || null;
  const validDays = Number(formData.get("valid_days") ?? 7);

  if (professorLabel.length < 2) {
    return { ok: false, message: "نام یا برچسب استاد را وارد کنید." };
  }

  const rawCode = `PROF-${crypto.randomBytes(2).toString("hex").toUpperCase()}-${crypto
    .randomBytes(2)
    .toString("hex")
    .toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

  const codeHash = crypto.createHash("sha256").update(rawCode).digest("hex");
  const expiresAt = new Date(Date.now() + Math.max(1, Math.min(validDays, 90)) * 86400_000);

  const { data, error } = await guard.supabase
    .from("professor_invite_codes")
    .insert({
      code_hash: codeHash,
      bound_email: boundEmail,
      bound_phone: boundPhone,
      professor_label: professorLabel,
      expires_at: expiresAt.toISOString(),
      created_by: guard.userId,
    })
    .select("id")
    .single();

  if (error) return { ok: false, message: `خطا در صدور کد استاد: ${error.message}` };

  await logAdminAudit(
    guard.supabase,
    guard.userId,
    "generate_professor_invite",
    "professor_invite_codes",
    data.id,
    { professorLabel, boundEmail, boundPhone }
  );
  revalidatePath("/", "layout");

  return {
    ok: true,
    message:
      "کد دعوت یک‌بارمصرف ساخته شد. این کد فقط همین یک بار نمایش داده می‌شود — همین الان کپی و برای استاد ارسال کنید.",
    data: { rawCode, expiresAt: expiresAt.toISOString() },
  };
}

export async function reviewProfessorCourseAction(
  assignmentId: string,
  approvalStatus: "approved" | "rejected"
): Promise<ActionState> {
  const guard = await requireAdminAal2();
  if (!guard.ok) return { ok: false, message: guard.message };

  const { error } = await guard.supabase
    .from("professor_courses")
    .update({ approval_status: approvalStatus })
    .eq("id", assignmentId);

  if (error) return { ok: false, message: `خطا در بررسی درخواست استاد: ${error.message}` };

  await logAdminAudit(
    guard.supabase,
    guard.userId,
    `professor_course_${approvalStatus}`,
    "professor_courses",
    assignmentId
  );
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: approvalStatus === "approved" ? "دسترسی درس برای استاد تأیید شد." : "درخواست استاد رد شد.",
  };
}

export async function importCourseJsonAction(formData: FormData): Promise<ActionState> {
  const guard = await requireAdminAal2();
  if (!guard.ok) return { ok: false, message: guard.message };

  const courseId = String(formData.get("course_id") ?? "").trim();
  const chapterId = String(formData.get("chapter_id") ?? "").trim();
  const rawJson = String(formData.get("json_payload") ?? "").trim();

  if (!courseId || !chapterId || !rawJson) {
    return { ok: false, message: "درس، فصل و متن فایل JSON را کامل وارد کنید." };
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(rawJson);
  } catch {
    return { ok: false, message: "ساختار JSON معتبر نیست (خطای نحوی)." };
  }

  const validated = BulkImportBatchSchema.safeParse(parsedRaw);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    return {
      ok: false,
      message: `خطای اعتبارسنجی در ${firstIssue.path.join(".")}: ${firstIssue.message}`,
    };
  }

  const batch = validated.data;
  let uncertainCount = 0;

  if (batch.sections.length > 0) {
    const rows = batch.sections.map((s) => {
      if (s.is_uncertain) uncertainCount++;
      return {
        course_id: courseId,
        chapter_id: chapterId,
        section_type: s.section_type,
        title: s.title,
        content_md: s.content_md,
        asset_path: s.asset_path ?? null,
        source_ref: s.source_ref,
        is_uncertain: s.is_uncertain,
        uncertain_note: s.uncertain_note,
        sort_order: s.sort_order,
        status: "draft" as const,
        created_by: guard.userId,
      };
    });
    const { error } = await guard.supabase.from("study_sections").insert(rows);
    if (error) return { ok: false, message: `خطا در ورود بخش‌های مطالعه: ${error.message}` };
  }

  for (const q of batch.questions) {
    if (q.is_uncertain) uncertainCount++;
    const { data: insertedPrompt, error: promptErr } = await guard.supabase
      .from("question_prompts")
      .insert({
        course_id: courseId,
        chapter_id: chapterId,
        q_type: q.q_type,
        prompt: q.prompt,
        asset_path: q.asset_path ?? null,
        prompt_payload: q.prompt_payload,
        is_important: q.is_important,
        source_ref: q.source_ref,
        is_uncertain: q.is_uncertain,
        uncertain_note: q.uncertain_note,
        status: "draft",
        created_by: guard.userId,
      })
      .select("id")
      .single();

    if (promptErr || !insertedPrompt) {
      return { ok: false, message: `خطا در ورود صورت سؤال: ${promptErr?.message}` };
    }

    const { error: keyErr } = await guard.supabase.from("question_keys").insert({
      question_id: insertedPrompt.id,
      correct_payload: q.correct_payload,
      explanation: q.explanation,
    });

    if (keyErr) {
      return { ok: false, message: `خطا در ثبت کلید پاسخ: ${keyErr.message}` };
    }
  }

  if (batch.flashcards.length > 0) {
    const rows = batch.flashcards.map((f) => {
      if (f.is_uncertain) uncertainCount++;
      return {
        course_id: courseId,
        chapter_id: chapterId,
        front_text: f.front_text,
        front_asset_path: f.front_asset_path ?? null,
        back_text: f.back_text,
        back_asset_path: f.back_asset_path ?? null,
        is_bidirectional: f.is_bidirectional,
        source_ref: f.source_ref,
        is_uncertain: f.is_uncertain,
        status: "draft" as const,
        created_by: guard.userId,
      };
    });
    const { error } = await guard.supabase.from("flashcards").insert(rows);
    if (error) return { ok: false, message: `خطا در ورود فلش‌کارت‌ها: ${error.message}` };
  }

  if (batch.exam_night_items.length > 0) {
    const rows = batch.exam_night_items.map((e) => {
      if (e.is_uncertain) uncertainCount++;
      return {
        course_id: courseId,
        chapter_id: chapterId,
        kind: e.kind,
        content_md: e.content_md,
        source_ref: e.source_ref,
        is_uncertain: e.is_uncertain,
        status: "draft" as const,
        created_by: guard.userId,
      };
    });
    const { error } = await guard.supabase.from("exam_night_items").insert(rows);
    if (error) return { ok: false, message: `خطا در ورود بخش شب امتحان: ${error.message}` };
  }

  await logAdminAudit(guard.supabase, guard.userId, "bulk_import_json", "chapters", chapterId, {
    source_document_name: batch.source_document_name,
    sections: batch.sections.length,
    questions: batch.questions.length,
    flashcards: batch.flashcards.length,
    exam_night_items: batch.exam_night_items.length,
    uncertainCount,
  });

  revalidatePath("/", "layout");
  return {
    ok: true,
    message: `ورود گروهی با موفقیت در حالت «پیش‌نویس» ثبت شد: ${batch.sections.length} بخش، ${batch.questions.length} سؤال، ${batch.flashcards.length} فلش‌کارت و ${batch.exam_night_items.length} مورد شب امتحان (${uncertainCount} مورد نامطمئن برای بازبینی).`,
  };
}
