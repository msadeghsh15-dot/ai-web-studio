"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function StudentLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setMsg("ایمیل یا رمز عبور نادرست است.");
      setLoading(false);
      return;
    }
    // Register active single-session token atomically
    const sessionToken = crypto.randomUUID();
    await supabase.rpc("register_active_session", {
      p_session_token: sessionToken,
      p_device_label: navigator.userAgent.slice(0, 80),
    });
    setMsg("ورود موفق! در حال انتقال به داشبورد...");
    setLoading(false);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className="rounded-3xl border border-line bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold">ورود دانشجو</h1>
        <p className="mt-1 text-sm text-muted">با ایمیل و رمز عبور حساب خود وارد شوید.</p>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-1">ایمیل</label>
            <input
              id="email"
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm min-h-[44px]"
              placeholder="student@example.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium mb-1">رمز عبور</label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm min-h-[44px]"
            />
          </div>
          {msg && <p className="rounded-xl bg-paper p-3 text-sm text-brand">{msg}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-brand py-3 text-sm font-bold text-white dark:text-paper min-h-[44px] disabled:opacity-60"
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
