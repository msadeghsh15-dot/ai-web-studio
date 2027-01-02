"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/catalog";
  const reason = searchParams.get("reason");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(
    reason === "displaced"
      ? "نشست شما روی دستگاه دیگری فعال شده یا منقضی است. لطفاً دوباره وارد شوید."
      : null
  );
  const [isError, setIsError] = useState(reason === "displaced");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    setIsError(false);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setIsError(true);
      setMsg("ایمیل یا رمز عبور نادرست است.");
      setLoading(false);
      return;
    }

    // Register active single-device session via server API so httpOnly cookie is set
    const sessRes = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceLabel: navigator.userAgent.slice(0, 80) }),
    });

    if (!sessRes.ok) {
      setIsError(true);
      setMsg("ورود انجام شد اما ثبت نشست امن دستگاه با خطا مواجه شد. لطفاً دوباره تلاش کنید.");
      setLoading(false);
      return;
    }

    const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/catalog";
    setMsg("ورود موفق! در حال انتقال...");
    router.push(safeNext);
    router.refresh();
  }

  return (
    <main className="ambient-emerald-mesh mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className="rounded-3xl border border-line bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold">ورود دانشجو</h1>
        <p className="mt-1 text-sm text-muted">با ایمیل و رمز عبور حساب خود وارد شوید.</p>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium">
              ایمیل
            </label>
            <input
              id="email"
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm"
              placeholder="student@example.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium">
              رمز عبور
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm"
            />
          </div>
          {msg && (
            <p
              role={isError ? "alert" : "status"}
              aria-live="polite"
              className={`rounded-xl border p-3 text-sm ${
                isError
                  ? "border-amber/40 bg-amber/10 text-ink"
                  : "border-brand/30 bg-paper text-brand"
              }`}
            >
              {msg}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] w-full rounded-xl bg-brand py-3 text-sm font-bold text-white disabled:opacity-60 dark:text-paper"
          >
            {loading ? "در حال ورود..." : "ورود به حساب"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-muted">
          هنوز حساب ندارید؟{" "}
          <Link href="/auth/register" className="font-bold text-brand underline">
            ثبت‌نام دانشجو
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function StudentLoginPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-md p-10 text-center text-sm text-muted">در حال بارگذاری...</main>}>
      <LoginFormInner />
    </Suspense>
  );
}
