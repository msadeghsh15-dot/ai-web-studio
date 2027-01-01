"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function StudentRegisterPage() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    if (!/^09[0-9]{9}$/.test(phone.trim())) {
      setMsg("شماره موبایل باید ۱۱ رقم و با 09 شروع شود.");
      setLoading(false);
      return;
    }
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error || !data.user) {
      setMsg(error?.message || "خطا در ثبت‌نام. لطفاً دوباره تلاش کنید.");
      setLoading(false);
      return;
    }
    const { error: profErr } = await supabase.from("profiles").insert({
      id: data.user.id,
      full_name: fullName.trim(),
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
    });
    if (profErr) {
      setMsg("حساب ساخته شد اما ثبت پروفایل با خطا مواجه شد (احتمالاً شماره موبایل تکراری است).");
    } else {
      setMsg("ثبت‌نام انجام شد! ایمیل خود را برای تأیید حساب بررسی کنید.");
    }
    setLoading(false);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className="rounded-3xl border border-line bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold">ثبت‌نام دانشجو</h1>
        <p className="mt-1 text-sm text-muted">
          با ساخت حساب می‌توانید کل ساختار درس‌ها و امکانات را ببینید؛ فعال‌سازی هر درس پس از تهیه اشتراک انجام می‌شود.
        </p>

        <form onSubmit={handleRegister} className="mt-6 space-y-4">
          <div>
            <label htmlFor="fullName" className="block text-sm font-medium mb-1">نام و نام خانوادگی</label>
            <input id="fullName" required value={fullName} onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm min-h-[44px]" />
          </div>
          <div>
            <label htmlFor="phone" className="block text-sm font-medium mb-1">شماره موبایل (یکتا)</label>
            <input id="phone" required dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)}
              placeholder="09123456789"
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm min-h-[44px]" />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-1">ایمیل</label>
            <input id="email" type="email" required dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm min-h-[44px]" />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium mb-1">رمز عبور (حداقل ۸ کاراکتر)</label>
            <input id="password" type="password" required minLength={8} dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm min-h-[44px]" />
          </div>
          {msg && <p className="rounded-xl bg-paper p-3 text-sm text-brand">{msg}</p>}
          <button type="submit" disabled={loading}
            className="w-full rounded-xl bg-brand py-3 text-sm font-bold text-white dark:text-paper min-h-[44px]">
            {loading ? "در حال ثبت‌نام..." : "ساخت حساب دانشجویی"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-muted">
          قبلاً ثبت‌نام کرده‌اید؟{" "}
          <Link href="/auth/login" className="font-bold text-brand underline">ورود</Link>
        </p>
      </div>
    </main>
  );
}
