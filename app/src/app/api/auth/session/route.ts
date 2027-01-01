import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

const COOKIE_NAME = "darsyar_device_token";

/**
 * Registers the active single-device session via atomic RPC and stores
 * the raw token strictly in an httpOnly cookie (replacing localStorage).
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
  const deviceLabel = String(body.deviceLabel ?? req.headers.get("user-agent") ?? "web").slice(0, 120);
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

  const { data, error } = await supabase.rpc("register_active_session", {
    p_token_hash: tokenHash,
    p_device_label: deviceLabel,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const res = NextResponse.json({
    ok: true,
    displacedPrevious: Boolean(data),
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
