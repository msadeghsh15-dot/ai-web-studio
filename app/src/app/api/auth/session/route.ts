import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

const COOKIE_NAME = "darsyar_device_token";

/**
 * Registers the active single-device session via atomic RPC (p_session_token)
 * and stores the raw token strictly in an httpOnly cookie.
 */
export async function POST(req: NextRequest) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { deviceLabel?: string };
  const deviceLabel = String(
    body.deviceLabel ?? req.headers.get("user-agent") ?? "web"
  ).slice(0, 120);
  const rawToken = crypto.randomBytes(32).toString("hex");

  const { data, error } = await supabase.rpc("register_active_session", {
    p_session_token: rawToken,
    p_device_label: deviceLabel,
  });

  if (error) {
    console.error("[session] register_active_session failed:", error.code);
    return NextResponse.json(
      { error: "ثبت نشست امن دستگاه با خطا مواجه شد." },
      { status: 500 }
    );
  }

  const displacedPrevious = Boolean(
    data && typeof data === "object" && "displaced_previous" in data
      ? (data as { displaced_previous?: boolean }).displaced_previous
      : false
  );

  const res = NextResponse.json({
    ok: true,
    displacedPrevious,
  });

  res.cookies.set(COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return res;
}

/**
 * Revokes the active single-device session in DB, clears httpOnly cookie, and signs out.
 */
export async function DELETE() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    await supabase.rpc("revoke_active_session");
    await supabase.auth.signOut();
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE_NAME);
  return res;
}
