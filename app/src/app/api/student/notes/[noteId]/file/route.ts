import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Streams a protected course note PDF strictly for authenticated + enrolled students
 * (or admin / course professor). RLS on both course_notes and storage.objects enforces access.
 * Returns application/octet-stream with no-store so browsers never auto-download raw files.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ noteId: string }> }
) {
  const { noteId } = await context.params;
  if (!UUID_RE.test(noteId)) {
    return NextResponse.json({ error: "شناسه جزوه نامعتبر است." }, { status: 400 });
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });
  }

  const { data: note, error: noteErr } = await supabase
    .from("course_notes")
    .select("id, course_id, storage_path, status")
    .eq("id", noteId)
    .eq("status", "published")
    .maybeSingle();

  if (noteErr || !note || !note.storage_path) {
    return NextResponse.json(
      { error: "فایل PDF برای این جزوه یافت نشد یا دسترسی شما فعال نیست." },
      { status: 404 }
    );
  }

  const { data: blob, error: dlErr } = await supabase.storage
    .from("protected-notes")
    .download(note.storage_path);

  if (dlErr || !blob) {
    return NextResponse.json(
      { error: "امکان دریافت امن فایل از کتابخانه وجود ندارد." },
      { status: 403 }
    );
  }

  const arrayBuffer = await blob.arrayBuffer();
  return new NextResponse(arrayBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
