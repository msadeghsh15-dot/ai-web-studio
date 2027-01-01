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

const UuidSchema = z.string().uuid();
const ValidDaysSchema = z.coerce.number().int().min(1).max(90);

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

  if (error) {
    console.error("[admin] createMajorAction error:", error.code);
    return { ok: false, message: "ثبت رشته با خطا مواجه شد (ممکن است شناسه تکراری باشد)." };
  }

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

  if (
    !UuidSchema.safeParse(majorId).success ||
    title.length < 2 ||
    !Number.isInteger(termNumber) ||
    termNumber < 1 ||
    termNumber > 16
  ) {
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

  if (error) {
    console.error("[admin] createSemesterAction error:", error.code);
    return { ok: false, message: "ثبت ترم با خطا مواجه شد." };
  }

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

  if (!UuidSchema.safeParse(semesterId).success || title.length < 2) {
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

  if (error) {
    console.error("[admin] createCourseAction error:", error.code);
    return { ok: false, message: "ثبت درس با خطا مواجه شد." };
  }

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

  if (!UuidSchema.safeParse(courseId).success || title.length < 2) {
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

  if (error) {
    console.error("[admin] createChapterAction error:", error.code);
    return { ok: false, message: "ثبت فصل با خطا مواجه شد." };
  }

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
  if (!parsedTable.success || !UuidSchema.safeParse(id).success) {
    return { ok: false, message: "جدول یا شناسه نامعتبر است." };
  }

  // Prevent publishing a question without a key
  if (parsedTable.data === "question_prompts" && nextStatus === "published") {
    const { data: keyRow } = await guard.supabase
      .from("question_keys")
      .select("question_id")
      .eq("question_id", id)
      .maybeSingle();
    if (!keyRow) {
      return { ok: false, message: "این سؤال کلید پاسخ ندارد و قابل انتشار نیست." };
    }
  }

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

  if (error) {
    console.error("[admin] setPublishStatusAction error:", error.code);
    return { ok: false, message: "تغییر وضعیت انتشار با خطا مواجه شد." };
  }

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

  if (!identifier || !UuidSchema.safeParse(courseId).success || !expiresAtRaw) {
    return { ok: false, message: "شماره/ایمیل دانشجو، درس و تاریخ پایان اشتراک الزامی است." };
  }

  const startsAt = startsAtRaw ? new Date(startsAtRaw) : new Date();
  const expiresAt = new Date(expiresAtRaw);
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(expiresAt.getTime()) || expiresAt <= startsAt) {
    return { ok: false, message: "تاریخ پایان اشتراک باید بعد از تاریخ شروع باشد." };
  }

  // Two separate exact queries instead of interpolated .or() (Muse Round 4 injection fix)
  let profile: { id: string; full_name: string } | null = null;
  if (identifier.includes("@")) {
    const { data } = await guard.supabase
      .from("profiles")
      .select("id, full_name")
      .eq("email", identifier.toLowerCase())
      .maybeSingle();
    profile = data;
  } else {
    const { data } = await guard.supabase
      .from("profiles")
      .select("id, full_name")
      .eq("phone", identifier)
      .maybeSingle();
    profile = data;
  }

  if (!profile) {
    return { ok: false, message: "دانشجویی با این شماره یا ایمیل پیدا نشد." };
  }

  // Correct table name: course_enrollments (upsert to support clean renewal)
  const { data, error } = await guard.supabase
    .from("course_enrollments")
    .upsert(
      {
        user_id: profile.id,
        course_id: courseId,
        starts_at: startsAt.toISOString(),
        expires_at: expiresAt.toISOString(),
        revoked_at: null,
        activated_by: guard.userId,
        note,
      },
      { onConflict: "user_id,course_id" }
    )
    .select("id")
    .single();

  if (error) {
    console.error("[admin] grantEnrollmentAction error:", error.code);
    return { ok: false, message: "فعال‌سازی اشتراک با خطا مواجه شد." };
  }

  await guard.supabase
    .from("enrollment_requests")
    .update({ status: "approved" })
    .eq("user_id", profile.id)
    .eq("course_id", courseId)
    .eq("status", "pending");

  await logAdminAudit(
    guard.supabase,
    guard.userId,
    "grant_enrollment",
    "course_enrollments",
    data.id,
    {
      studentId: profile.id,
      courseId,
      startsAt: startsAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
    }
  );
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: `اشتراک درس برای «${profile.full_name}» تا تاریخ ${expiresAt.toLocaleDateString("fa-IR")} فعال شد.`,
  };
}

export async function revokeEnrollmentAction(enrollmentId: string): Promise<ActionState> {
  const guard = await requireAdminAal2();
  if (!guard.ok) return { ok: false, message: guard.message };

  if (!UuidSchema.safeParse(enrollmentId).success) {
    return { ok: false, message: "شناسه اشتراک نامعتبر است." };
  }

  const { error } = await guard.supabase
    .from("course_enrollments")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", enrollmentId);

  if (error) {
    console.error("[admin] revokeEnrollmentAction error:", error.code);
    return { ok: false, message: "لغو اشتراک با خطا مواجه شد." };
  }

  await logAdminAudit(
    guard.supabase,
    guard.userId,
    "revoke_enrollment",
    "course_enrollments",
    enrollmentId
  );
  revalidatePath("/", "layout");
  return { ok: true, message: "اشتراک با موفقیت لغو شد." };
}

export async function generateProfessorInviteAction(formData: FormData): Promise<ActionState> {
  const guard = await requireAdminAal2();
  if (!guard.ok) return { ok: false, message: guard.message };

  const professorLabel = String(formData.get("professor_label") ?? "").trim();
  const boundEmail = String(formData.get("bound_email") ?? "").trim() || null;
  const boundPhone = String(formData.get("bound_phone") ?? "").trim() || null;
  const validDaysParsed = ValidDaysSchema.safeParse(formData.get("valid_days") ?? 7);

  if (professorLabel.length < 2) {
    return { ok: false, message: "نام یا برچسب استاد را وارد کنید." };
  }
  if (!validDaysParsed.success) {
    return { ok: false, message: "مدت اعتبار کد باید عددی بین ۱ تا ۹۰ روز باشد." };
  }

  // 128-bit cryptographic entropy (Muse Round 4 security fix: resistant to offline brute-force)
  const rawHex = crypto.randomBytes(16).toString("hex").toUpperCase();
  const rawCode = `PROF-${rawHex.slice(0, 8)}-${rawHex.slice(8, 16)}-${rawHex.slice(16, 24)}-${rawHex.slice(24, 32)}`;

  const codeHash = crypto.createHash("sha256").update(rawCode).digest("hex");
  const expiresAt = new Date(Date.now() + validDaysParsed.data * 86400_000);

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

  if (error) {
    console.error("[admin] generateProfessorInviteAction error:", error.code);
    return { ok: false, message: "صدور کد استاد با خطا مواجه شد." };
  }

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
      "کد دعوت یک‌بارمصرف ۱۲۸-بیتی ساخته شد. این کد فقط همین یک بار نمایش داده می‌شود — همین الان کپی و برای استاد ارسال کنید.",
    data: { rawCode, expiresAt: expiresAt.toISOString() },
  };
}

export async function reviewProfessorCourseAction(
  assignmentId: string,
  approvalStatus: "approved" | "rejected"
): Promise<ActionState> {
  const guard = await requireAdminAal2();
  if (!guard.ok) return { ok: false, message: guard.message };

  if (!UuidSchema.safeParse(assignmentId).success) {
    return { ok: false, message: "شناسه درخواست نامعتبر است." };
  }

  const { error } = await guard.supabase
    .from("professor_courses")
    .update({ approval_status: approvalStatus })
    .eq("id", assignmentId);

  if (error) {
    console.error("[admin] reviewProfessorCourseAction error:", error.code);
    return { ok: false, message: "به‌روزرسانی وضعیت درخواست استاد با خطا مواجه شد." };
  }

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

  if (
    !UuidSchema.safeParse(courseId).success ||
    !UuidSchema.safeParse(chapterId).success ||
    !rawJson
  ) {
    return { ok: false, message: "درس، فصل و متن فایل JSON را کامل وارد کنید." };
  }

  if (rawJson.length > 500_000) {
    return { ok: false, message: "حجم فایل JSON بیش از حد مجاز (۵۰۰ کیلوبایت) است." };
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
      message: `خطای اعتبارسنجی در ${firstIssue.path.join(".") || "ریشه"}: ${firstIssue.message}`,
    };
  }

  const batch = validated.data;
  const idempotencyKey =
    batch.idempotency_key ??
    crypto.createHash("sha256").update(`${courseId}:${chapterId}:${rawJson}`).digest("hex").slice(0, 32);

  // Atomic transactional Postgres RPC (all-or-nothing + idempotent on retry)
  const { data, error } = await guard.supabase.rpc("import_course_bundle_atomic", {
    p_course_id: courseId,
    p_chapter_id: chapterId,
    p_payload: batch,
    p_idempotency_key: idempotencyKey,
  });

  if (error) {
    console.error("[admin] import_course_bundle_atomic error:", error.code, error.message);
    if (error.message?.includes("DUPLICATE_IDEMPOTENCY_KEY")) {
      return { ok: false, message: "این بسته JSON قبلاً دقیقاً با همین محتوا وارد شده است." };
    }
    if (error.message?.includes("CHAPTER_COURSE_MISMATCH")) {
      return { ok: false, message: "فصل انتخاب‌شده متعلق به این درس نیست." };
    }
    return { ok: false, message: "ورود گروهی با خطا مواجه شد و هیچ رکورد ناقصی ثبت نشد." };
  }

  const summary = (data ?? {}) as {
    sections_count?: number;
    questions_count?: number;
    flashcards_count?: number;
    exam_night_count?: number;
    uncertain_count?: number;
  };

  revalidatePath("/", "layout");
  return {
    ok: true,
    message: `ورود گروهی به‌صورت اتمیک در حالت «پیش‌نویس» ثبت شد: ${summary.sections_count ?? 0} بخش، ${summary.questions_count ?? 0} سؤال، ${summary.flashcards_count ?? 0} فلش‌کارت و ${summary.exam_night_count ?? 0} مورد شب امتحان (${summary.uncertain_count ?? 0} مورد نامطمئن برای بازبینی).`,
  };
}
