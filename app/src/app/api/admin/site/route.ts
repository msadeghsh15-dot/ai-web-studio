import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, isAdmin: false };
  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  return { supabase, user, isAdmin: roleRow?.role === "admin" };
}

function slugifySafe(input: string, fallbackPrefix: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || `${fallbackPrefix}-${Date.now().toString(36)}`;
}

export async function GET() {
  const { supabase, user, isAdmin } = await requireAdmin();
  if (!user || !isAdmin) {
    return NextResponse.json({ error: "دسترسی فقط برای مدیر سایت مجاز است." }, { status: 403 });
  }

  const [
    majorsRes,
    semestersRes,
    coursesRes,
    chaptersRes,
    notesRes,
    sectionsRes,
    examItemsRes,
    settingsRes,
    announcementsRes,
  ] = await Promise.all([
    supabase.from("majors").select("id, title, slug, status, sort_order").order("sort_order").order("title"),
    supabase.from("semesters").select("id, major_id, term_number, title, status").order("term_number"),
    supabase
      .from("courses")
      .select("id, semester_id, title, slug, instructor_name, status, sort_order")
      .order("sort_order")
      .order("title"),
    supabase.from("chapters").select("id, course_id, title, status, sort_order").order("sort_order"),
    supabase
      .from("course_notes")
      .select("id, course_id, note_type, title, summary, storage_path, status, created_at")
      .order("created_at", { ascending: false })
      .limit(150),
    supabase
      .from("study_sections")
      .select("id, course_id, chapter_id, title, status, created_at")
      .order("created_at", { ascending: false })
      .limit(150),
    supabase
      .from("exam_night_items")
      .select("id, course_id, kind, content_md, status, created_at")
      .order("created_at", { ascending: false })
      .limit(150),
    supabase.from("site_settings").select("key, value"),
    supabase
      .from("site_announcements")
      .select("id, title, body, variant, is_active, created_at")
      .order("created_at", { ascending: false }),
  ]);

  const settings: Record<string, string> = {};
  for (const row of settingsRes.data ?? []) {
    settings[row.key] = row.value;
  }

  return NextResponse.json(
    {
      majors: majorsRes.data ?? [],
      semesters: semestersRes.data ?? [],
      courses: coursesRes.data ?? [],
      chapters: chaptersRes.data ?? [],
      notes: notesRes.data ?? [],
      studySections: sectionsRes.data ?? [],
      examNightItems: examItemsRes.data ?? [],
      settings,
      announcements: announcementsRes.data ?? [],
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  const { supabase, user, isAdmin } = await requireAdmin();
  if (!user || !isAdmin) {
    return NextResponse.json({ error: "دسترسی فقط برای مدیر سایت مجاز است." }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(body.action ?? "");

  // --- MAJORS ---
  if (action === "create_major") {
    const title = String(body.title ?? "").trim();
    if (!title) return NextResponse.json({ error: "عنوان رشته الزامی است." }, { status: 400 });
    const slug = slugifySafe(String(body.slug ?? ""), "major");
    const sortOrder = Number(body.sortOrder ?? 10);
    const { error } = await supabase.from("majors").insert({
      title,
      slug,
      status: "published",
      sort_order: sortOrder,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "update_major") {
    const id = String(body.id ?? "");
    const title = String(body.title ?? "").trim();
    const status = String(body.status ?? "published");
    if (!id || !title) return NextResponse.json({ error: "اطلاعات رشته ناقص است." }, { status: 400 });
    const { error } = await supabase.from("majors").update({ title, status }).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "delete_major") {
    const id = String(body.id ?? "");
    const { error } = await supabase.from("majors").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  // --- SEMESTERS (TERMS) ---
  if (action === "create_semester") {
    const majorId = String(body.majorId ?? "");
    const termNumber = Math.min(Math.max(Number(body.termNumber ?? 1), 1), 14);
    const title = String(body.title ?? "").trim() || `ترم ${termNumber}`;
    if (!majorId) return NextResponse.json({ error: "انتخاب رشته الزامی است." }, { status: 400 });
    const { error } = await supabase.from("semesters").insert({
      major_id: majorId,
      term_number: termNumber,
      title,
      status: "published",
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "delete_semester") {
    const id = String(body.id ?? "");
    const { error } = await supabase.from("semesters").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  // --- COURSES ---
  if (action === "create_course") {
    const semesterId = String(body.semesterId ?? "");
    const title = String(body.title ?? "").trim();
    const instructorName = String(body.instructorName ?? "").trim();
    if (!semesterId || !title) {
      return NextResponse.json({ error: "ترم و نام درس الزامی است." }, { status: 400 });
    }
    const slug = slugifySafe(String(body.slug ?? ""), "course");
    const { error } = await supabase.from("courses").insert({
      semester_id: semesterId,
      title,
      slug,
      instructor_name: instructorName,
      status: "published",
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "update_course") {
    const id = String(body.id ?? "");
    const title = String(body.title ?? "").trim();
    const instructorName = String(body.instructorName ?? "").trim();
    const status = String(body.status ?? "published");
    if (!id || !title) return NextResponse.json({ error: "اطلاعات درس ناقص است." }, { status: 400 });
    const { error } = await supabase
      .from("courses")
      .update({ title, instructor_name: instructorName, status })
      .eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "delete_course") {
    const id = String(body.id ?? "");
    const { error } = await supabase.from("courses").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  // --- CHAPTERS & CONTENT SECTIONS ---
  if (action === "create_chapter") {
    const courseId = String(body.courseId ?? "");
    const title = String(body.title ?? "").trim();
    if (!courseId || !title) return NextResponse.json({ error: "درس و عنوان فصل الزامی است." }, { status: 400 });
    const { error } = await supabase.from("chapters").insert({
      course_id: courseId,
      title,
      status: "published",
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "delete_chapter") {
    const id = String(body.id ?? "");
    const { error } = await supabase.from("chapters").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "create_exam_night_item") {
    const courseId = String(body.courseId ?? "");
    const kind = String(body.kind ?? "summary");
    const contentMd = String(body.contentMd ?? "").trim();
    if (!courseId || !contentMd) {
      return NextResponse.json({ error: "درس و متن نکته شب امتحان الزامی است." }, { status: 400 });
    }
    const { error } = await supabase.from("exam_night_items").insert({
      course_id: courseId,
      kind,
      content_md: contentMd,
      status: "published",
      created_by: user.id,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "delete_exam_night_item") {
    const id = String(body.id ?? "");
    const { error } = await supabase.from("exam_night_items").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "delete_study_section") {
    const id = String(body.id ?? "");
    const { error } = await supabase.from("study_sections").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  // --- SITE SETTINGS (TEXTS) ---
  if (action === "save_site_settings") {
    const entries = body.settings as Record<string, string> | undefined;
    if (!entries || typeof entries !== "object") {
      return NextResponse.json({ error: "مقادیر تنظیمات نامعتبر است." }, { status: 400 });
    }
    const rows = Object.entries(entries).map(([key, value]) => ({
      key,
      value: String(value ?? ""),
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }));
    const { error } = await supabase.from("site_settings").upsert(rows, { onConflict: "key" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  // --- GLOBAL ANNOUNCEMENTS ---
  if (action === "create_announcement") {
    const title = String(body.title ?? "").trim();
    const content = String(body.body ?? "").trim();
    const variant = ["info", "warning", "success"].includes(String(body.variant))
      ? String(body.variant)
      : "info";
    if (!title) return NextResponse.json({ error: "عنوان اعلان الزامی است." }, { status: 400 });
    const { error } = await supabase.from("site_announcements").insert({
      title,
      body: content,
      variant,
      is_active: true,
      created_by: user.id,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "toggle_announcement") {
    const id = String(body.id ?? "");
    const isActive = Boolean(body.isActive);
    const { error } = await supabase
      .from("site_announcements")
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "delete_announcement") {
    const id = String(body.id ?? "");
    const { error } = await supabase.from("site_announcements").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "عملیات نامعتبر است." }, { status: 400 });
}
