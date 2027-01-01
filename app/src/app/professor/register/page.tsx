"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ProfessorRegisterPage() {
  const [inviteCode, setInviteCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    const supabase = createClient();

    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error || !data.user) {
      setMsg(error?.message || "خطا در ایجاد حساب استاد.");
      setLoading(false);
      return;
    }

    await supabase.from("profiles").insert({
      id: data.user.id,
      full_name: fullName.trim(),
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
    });

    // Atomic verification of one-time professor invite code in PostgreSQL
    const { error: rpcErr } = await supabase.rpc("redeem_professor_invite", {
      p_raw_code: inviteCode.trim(),
      p_course_ids: [],
    });

    if (rpcErr) {
      setMsg(`خطای کد تأیید استاد: ${rpcErr.message}`);
    } else {
      setMsg("حساب استادی تأیید شد! پس از ورود می‌توانید رشته‌ها، ترم‌ها و درس‌های تدریسی خود را برای تأیید مدیر انتخاب کنید.");
    }
    setLoading(false);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className="rounded-3xl border border-line bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold">ثبت‌نام اختصاصی اساتید</h1>
        <p className="mt-1 text-sm text-muted">
          برای جلوگیری از ثبت‌نام غیرمجاز، وارد کردن کد تأیید یک‌بارمصرف صادره از مدیر الزامی است.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="code" className="block text-sm font-medium mb-1">کد تأیید اختصاصی استاد</label>
            <input id="code" required dir="ltr" value={inviteCode} onChange={(e) => setInviteCode(e.target.value)}
              placeholder="PROF-XXXX-XXXX"
              className="w-full rounded-xl border border-amber/60 bg-paper px-3.5 py-2.5 text-sm font-mono min-h-[44px]" />
          </div>
          <div>
            <label htmlFor="fullName" className="block text-sm font-medium mb-1">نام و نام خانوادگی استاد</label>
            <input id="fullName" required value={fullName} onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm min-h-[44px]" />
          </div>
          <div>
            <label htmlFor="phone" className="block text-sm font-medium mb-1">شماره موبایل</label>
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
            <label htmlFor="password" className="block text-sm font-medium mb-1">رمز عبور</label>
            <input id="password" type="password" required minLength={8} dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm min-h-[44px]" />
          </div>
          {msg && <p className="rounded-xl bg-paper p-3 text-sm text-brand">{msg}</p>}
          <button type="submit" disabled={loading}
            className="w-full rounded-xl bg-brand py-3 text-sm font-bold text-white dark:text-paper min-h-[44px]">
            {loading ? "در حال بررسی کد..." : "تأیید کد و ساخت پنل استاد"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-muted">
          قبلاً ثبت‌نام کرده‌اید؟{" "}
          <Link href="/professor/login" className="font-bold text-brand underline">ورود اساتید</Link>
        </p>
      </div>
    </main>
  );
}
