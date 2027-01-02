import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const MAX_PDF_BYTES = 50 * 1024 * 1024; // 50 MB
const ALLOWED_NOTE_TYPES = new Set(["professor_note", "student_handwritten", "ai_summary"]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Direct PDF upload endpoint for admins and approved course professors.
 * Validates PDF magic header (%PDF-), uploads to private bucket `protected-notes`,
 * and creates a published row in `public.course_notes`.
 */
export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "لطفاً ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRow?.role !== "admin" && roleRow?.role !== "professor") {
    return NextResponse.json({ error: "فقط مدیر یا استاد درس مجاز به آپلود جزوه است." }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "فرمت درخواست نامعتبر است." }, { status: 400 });
  }

  const courseId = String(formData.get("courseId") ?? "").trim();
  const noteType = String(formData.get("noteType") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const summary = String(formData.get("summary") ?? "").trim();
  const pageCountRaw = Number.parseInt(String(formData.get("pageCount") ?? "0"), 10);
  const pageCount = Number.isFinite(pageCountRaw) && pageCountRaw > 0 ? pageCountRaw : 0;
  const file = formData.get("file");

  if (!UUID_RE.test(courseId)) {
    return NextResponse.json({ error: "درس انتخاب‌شده نامعتبر است." }, { status: 400 });
  }
  if (!ALLOWED_NOTE_TYPES.has(noteType)) {
    return NextResponse.json({ error: "نوع جزوه نامعتبر است." }, { status: 400 });
  }
  if (title.length < 2 || title.length > 180) {
    return NextResponse.json({ error: "عنوان جزوه باید بین ۲ تا ۱۸۰ کاراکتر باشد." }, { status: 400 });
  }
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "لطفاً یک فایل PDF معتبر انتخاب کنید." }, { status: 400 });
  }
  if (file.size > MAX_PDF_BYTES) {
    return NextResponse.json({ error: "حداکثر حجم مجاز فایل PDF برابر ۵۰ مگابایت است." }, { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  // Verify actual PDF magic bytes (%PDF-)
  const isPdfHeader =
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d;

  if (!isPdfHeader) {
    return NextResponse.json({ error: "فایل انتخاب‌شده یک PDF معتبر نیست." }, { status: 400 });
  }

  const storagePath = `${courseId}/${noteType}/${crypto.randomUUID()}.pdf`;
  const { error: uploadErr } = await supabase.storage
    .from("protected-notes")
    .upload(storagePath, bytes, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json(
      { error: `خطا در آپلود فایل به فضای امن: ${uploadErr.message}` },
      { status: 500 }
    );
  }

  const { data: inserted, error: dbErr } = await supabase
    .from("course_notes")
    .insert({
      course_id: courseId,
      note_type: noteType,
      title,
      summary,
      storage_path: storagePath,
      page_count: pageCount,
      content_markdown: "",
      status: "published",
    })
    .select("id, title, note_type, storage_path")
    .single();

  if (dbErr) {
    // Roll back orphan storage file if DB insert fails
    await supabase.storage.from("protected-notes").remove([storagePath]);
    return NextResponse.json(
      { error: `خطا در ثبت اطلاعات جزوه در دیتابیس: ${dbErr.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, note: inserted }, { status: 201 });
}
