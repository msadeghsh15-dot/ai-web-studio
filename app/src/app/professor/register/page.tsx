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
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    setIsError(false);
    const supabase = createClient();

    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error || !data.user) {
      setIsError(true);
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

    // Atomic verification of one-time professor invite code in PostgreSQL (non-rollback attempts)
    const { data: rpcData, error: rpcErr } = await supabase.rpc("redeem_professor_invite", {
      p_raw_code: inviteCode.trim(),
      p_course_ids: [],
    });

    if (rpcErr) {
      setIsError(true);
      setMsg("خطا در بررسی کد تأیید استاد. لطفاً دوباره تلاش کنید.");
    } else if (rpcData && typeof rpcData === "object" && rpcData.ok === false) {
      setIsError(true);
      const leftNote =
        typeof rpcData.attempts_left === "number"
          ? ` (تلاش‌های باقی‌مانده: ${rpcData.attempts_left})`
          : "";
      setMsg(`${rpcData.message ?? "کد تأیید نامعتبر است."}${leftNote}`);
    } else {
      setIsError(false);
      const rpcMessage =
        typeof rpcData?.message === "string" ? rpcData.message.trim() : "";
      setMsg(
        rpcMessage ||
          "حساب استاد ایجاد شد؛ هنوز درخواستی برای تدریس درس ثبت نشده است. پس از ورود، درس‌های موردنظر را برای بررسی مدیر درخواست کنید.",
      );
    }
    setLoading(false);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="animate-fade-up luxury-panel rounded-3xl p-7">
        <p className="text-xs font-bold text-amber">درگاه اختصاصی هیئت علمی</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink">ثبت‌نام اختصاصی اساتید</h1>
        <p className="mt-1.5 text-sm text-muted">
          برای جلوگیری از ثبت‌نام غیرمجاز، وارد کردن کد تأیید یک‌بارمصرف صادره از مدیر الزامی است.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="code" className="mb-1 block text-xs font-bold text-muted">
              کد تأیید اختصاصی استاد
            </label>
            <input
              id="code"
              required
              dir="ltr"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="PROF-XXXX-XXXX"
              className="min-h-[44px] w-full rounded-xl border border-amber/50 bg-paper px-3.5 py-2.5 font-mono text-sm"
            />
          </div>
          <div>
            <label htmlFor="fullName" className="mb-1 block text-xs font-bold text-muted">
              نام و نام خانوادگی استاد
            </label>
            <input
              id="fullName"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="phone" className="mb-1 block text-xs font-bold text-muted">
              شماره موبایل
            </label>
            <input
              id="phone"
              required
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="09123456789"
              className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="email" className="mb-1 block text-xs font-bold text-muted">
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
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-xs font-bold text-muted">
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
          <button
            type="submit"
            disabled={loading}
            className="btn-luxury-primary min-h-[46px] w-full rounded-xl px-4 text-sm font-bold disabled:opacity-60"
          >
            {loading ? "در حال بررسی کد و ثبت‌نام..." : "تأیید کد و ایجاد حساب استاد"}
          </button>
        </form>

        {msg && (
          <p
            role={isError ? "alert" : "status"}
            aria-live="polite"
            className={`mt-4 rounded-xl border p-3 text-xs font-bold ${
              isError
                ? "border-amber/40 bg-amber/10 text-amber"
                : "border-brand/40 bg-brand/10 text-brand"
            }`}
          >
            {msg}
          </p>
        )}

        <p className="mt-5 text-center text-xs text-muted">
          قبلاً ثبت‌نام کرده‌اید؟{" "}
          <Link href="/professor/login" className="font-bold text-brand hover:underline">
            ورود به پنل اساتید
          </Link>
        </p>
      </div>
    </main>
  );
}
