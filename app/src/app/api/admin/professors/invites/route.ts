import crypto from "crypto";
import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

async function requireAdmin() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { ok: false, message: "ابتدا وارد حساب مدیر شوید." },
        { status: 401 }
      ),
    };
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRow?.role !== "admin") {
    return {
      ok: false as const,
      response: NextResponse.json(
        { ok: false, message: "دسترسی فقط برای مدیر مجاز است." },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, supabase, userId: user.id };
}

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("professor_invite_codes")
    .select(
      "id, professor_label, bound_email, bound_phone, expires_at, used_at, revoked_at, attempts_used, max_attempts, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("[admin/professors/invites] GET error:", error.code);
    return NextResponse.json(
      { ok: false, message: "خواندن لیست کدهای دعوت ناموفق بود." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, invites: data ?? [] });
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const professorLabel = String(body?.professorLabel ?? "").trim();
  const boundEmail = String(body?.boundEmail ?? "").trim() || null;
  const boundPhone = String(body?.boundPhone ?? "").trim() || null;
  const validDays = Number(body?.validDays ?? 7);

  if (professorLabel.length < 2) {
    return NextResponse.json(
      { ok: false, message: "نام یا برچسب استاد حداقل ۲ کاراکتر باشد." },
      { status: 400 }
    );
  }
  if (!Number.isInteger(validDays) || validDays < 1 || validDays > 90) {
    return NextResponse.json(
      { ok: false, message: "مدت اعتبار کد باید بین ۱ تا ۹۰ روز باشد." },
      { status: 400 }
    );
  }

  const rawHex = crypto.randomBytes(16).toString("hex").toUpperCase();
  const rawCode = `PROF-${rawHex.slice(0, 8)}-${rawHex.slice(8, 16)}-${rawHex.slice(16, 24)}-${rawHex.slice(24, 32)}`;
  const codeHash = crypto.createHash("sha256").update(rawCode).digest("hex");
  const expiresAt = new Date(Date.now() + validDays * 86400_000).toISOString();

  const { data, error } = await auth.supabase
    .from("professor_invite_codes")
    .insert({
      code_hash: codeHash,
      professor_label: professorLabel,
      bound_email: boundEmail,
      bound_phone: boundPhone,
      expires_at: expiresAt,
      created_by: auth.userId,
    })
    .select(
      "id, professor_label, bound_email, bound_phone, expires_at, used_at, revoked_at, attempts_used, max_attempts, created_at"
    )
    .single();

  if (error) {
    console.error("[admin/professors/invites] POST error:", error.code, error.message);
    return NextResponse.json(
      { ok: false, message: "ساخت کد دعوت با خطا مواجه شد." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    rawCode,
    invite: data,
    message:
      "کد دعوت یک‌بارمصرف ساخته شد. این کد فقط همین یک بار نمایش داده می‌شود — الان کپی کنید.",
  });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const url = new URL(req.url);
  const id = url.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json(
      { ok: false, message: "شناسه کد دعوت ارسال نشده است." },
      { status: 400 }
    );
  }

  const { error } = await auth.supabase
    .from("professor_invite_codes")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .is("used_at", null);

  if (error) {
    console.error("[admin/professors/invites] DELETE error:", error.code);
    return NextResponse.json(
      { ok: false, message: "لغو کد دعوت ناموفق بود." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, message: "کد دعوت لغو شد." });
}
