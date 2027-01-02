import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

const DEVICE_COOKIE_NAME = "darsyar_device_token";

const PUBLIC_PATHS = [
  "/",
  "/catalog",
  "/auth/login",
  "/auth/register",
  "/professor/login",
  "/professor/register",
  "/api/auth/session",
  "/api/auth/me",
  "/api/catalog/tree",
];

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  // Keep /portal/* cloaked so page.tsx enforces timing-safe slug + aal2 and returns 404 for unknown slugs
  if (pathname.startsWith("/portal/")) return true;
  if (pathname.startsWith("/_next/") || pathname.startsWith("/media/") || pathname.startsWith("/favicon")) return true;
  return false;
}

/**
 * Guest-browsable course shells (/student/course/[courseId] and its /notes, /learn, /exam-night views).
 * Server components enforce zero protected-row queries when unauthenticated or unenrolled
 * and render a subscription-required gate. All /api/student/* endpoints remain strictly auth + session gated.
 */
function isGuestCourseShellPath(pathname: string): boolean {
  return pathname.startsWith("/student/course/");
}

export async function middleware(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Fail-closed: never silently allow access when Supabase env is missing (Muse Round 5 fix)
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json(
      { error: "پیکربندی سرویس احراز هویت ناقص است." },
      { status: 503 }
    );
  }

  const response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) {
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const { pathname } = request.nextUrl;
  if (isPublicPath(pathname)) {
    return response;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    // Allow guests to view course hubs & section subscription-gate shells without bouncing to /auth/login
    if (isGuestCourseShellPath(pathname)) {
      return response;
    }
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = pathname.startsWith("/professor")
      ? "/professor/login"
      : "/auth/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Strict admin-only role check on /admin and /api/admin routes
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (roleRow?.role !== "admin") {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "دسترسی فقط برای مدیر سایت مجاز است." }, { status: 403 });
      }
      const catalogUrl = request.nextUrl.clone();
      catalogUrl.pathname = "/catalog";
      return NextResponse.redirect(catalogUrl);
    }
  }

  // Role check on professor routes
  if (pathname.startsWith("/professor") || pathname.startsWith("/api/professor")) {
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (roleRow?.role !== "professor" && roleRow?.role !== "admin") {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "دسترسی فقط برای استاد یا مدیر مجاز است." }, { status: 403 });
      }
      const catalogUrl = request.nextUrl.clone();
      catalogUrl.pathname = "/catalog";
      return NextResponse.redirect(catalogUrl);
    }
  }

  // Enforce single-device session lock on protected student routes & APIs (Muse Round 5 fix)
  if (pathname.startsWith("/student") || pathname.startsWith("/api/student")) {
    const deviceToken = request.cookies.get(DEVICE_COOKIE_NAME)?.value ?? "";
    const { data: isValidSession, error: sessErr } = await supabase.rpc(
      "verify_active_session",
      { p_session_token: deviceToken }
    );

    if (sessErr || isValidSession !== true) {
      if (pathname.startsWith("/api/")) {
        const apiRes = NextResponse.json(
          { error: "نشست شما روی دستگاه دیگری فعال شده یا منقضی است. لطفاً دوباره وارد شوید." },
          { status: 401 }
        );
        apiRes.cookies.delete(DEVICE_COOKIE_NAME);
        return apiRes;
      }
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/auth/login";
      loginUrl.searchParams.set("reason", "displaced");
      loginUrl.searchParams.set("next", pathname);
      const redirectRes = NextResponse.redirect(loginUrl);
      redirectRes.cookies.delete(DEVICE_COOKIE_NAME);
      return redirectRes;
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|media/|favicon.ico).*)"],
};
