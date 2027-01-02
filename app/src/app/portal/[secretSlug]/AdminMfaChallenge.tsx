"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ShieldCheck } from "@/components/AppIcon";
import { createClient } from "@/lib/supabase/client";

/**
 * Interactive in-app TOTP (2FA / aal2) enrollment & verification component for Admin Portal.
 * Includes Muse Round 7 accessibility & security polish:
 * - Cleans up stale unverified TOTP factors before enrolling a new one
 * - Hides manual TOTP secret behind an explicit reveal toggle
 * - Allows pasting spaced 6-digit codes ("123 456") via maxLength=9
 * - Uses AA-compliant text-ink heading and aria-live status announcements
 */
export default function AdminMfaChallenge({ currentAal }: { currentAal: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [verifiedFactorId, setVerifiedFactorId] = useState<string | null>(null);
  const [enrollData, setEnrollData] = useState<{
    factorId: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [showSecret, setShowSecret] = useState(false);
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadFactors() {
      const supabase = createClient();
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (!active) return;
      if (error) {
        setIsError(true);
        setStatus("خطا در بررسی وضعیت تأیید دومرحله‌ای.");
      } else {
        const verified = data?.totp?.find((f) => f.status === "verified");
        setVerifiedFactorId(verified?.id ?? null);

        // Clean up any stale unverified TOTP factors so enrollment never hits factor limits
        const unverified = (data?.all ?? []).filter(
          (f) => f.factor_type === "totp" && f.status === "unverified"
        );
        for (const stale of unverified) {
          await supabase.auth.mfa.unenroll({ factorId: stale.id }).catch(() => null);
        }
      }
      setLoading(false);
    }
    loadFactors();
    return () => {
      active = false;
    };
  }, []);

  async function startEnroll() {
    setSubmitting(true);
    setStatus(null);
    setIsError(false);
    const supabase = createClient();
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Darsyar Admin TOTP",
    });
    if (error || !data) {
      setIsError(true);
      setStatus("شروع فعال‌سازی تأیید دومرحله‌ای با خطا مواجه شد.");
    } else {
      setEnrollData({
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
      setShowSecret(false);
    }
    setSubmitting(false);
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    const factorId = verifiedFactorId ?? enrollData?.factorId;
    if (!factorId) return;

    const cleanedCode = code.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleanedCode)) {
      setIsError(true);
      setStatus("کد تأیید باید دقیقاً ۶ رقم باشد.");
      return;
    }

    setSubmitting(true);
    setStatus("در حال بررسی کد ۶ رقمی...");
    setIsError(false);

    const supabase = createClient();
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code: cleanedCode,
    });

    if (error) {
      setIsError(true);
      setStatus("کد ۶ رقمی نادرست یا منقضی است. دوباره تلاش کنید.");
      setSubmitting(false);
      return;
    }

    setStatus("تأیید دومرحله‌ای (aal2) با موفقیت انجام شد! در حال ورود به پنل...");
    router.refresh();
  }

  return (
    <div className="animate-fade-up space-y-4 rounded-3xl border border-amber/40 bg-surface p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 shrink-0 text-amber" aria-hidden="true" />
        <h1 className="text-xl font-extrabold text-ink">تأیید دومرحله‌ای مدیر (2FA / aal2)</h1>
      </div>

      <p className="text-sm leading-7 text-ink">
        سطح نشست فعلی شما <code dir="ltr">{currentAal}</code> است. تا پیش از تأیید کد ۶ رقمی TOTP، هیچ‌یک از داده‌های پنل مدیریت از دیتابیس واکشی نمی‌شوند.
      </p>

      {loading ? (
        <p role="status" aria-live="polite" className="text-xs text-muted">
          در حال بررسی وضعیت 2FA حساب...
        </p>
      ) : !verifiedFactorId && !enrollData ? (
        <div className="space-y-3">
          <p className="text-xs text-muted">
            هنوز برنامه احراز هویت (مانند Google Authenticator) به این حساب متصل نشده است.
          </p>
          <button
            type="button"
            disabled={submitting}
            onClick={startEnroll}
            className="min-h-[44px] w-full rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-60 dark:text-paper"
          >
            {submitting ? "در حال آماده‌سازی..." : "فعال‌سازی تأیید دومرحله‌ای (TOTP)"}
          </button>
        </div>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4">
          {enrollData && (
            <div className="space-y-3 rounded-2xl border border-line bg-paper p-4 text-center">
              <p className="text-xs font-bold text-ink">
                این کد QR را در Google Authenticator اسکن کنید:
              </p>
              <img
                src={enrollData.qrCode}
                alt="کد QR تأیید دومرحله‌ای TOTP"
                className="mx-auto h-44 w-44 rounded-xl bg-white p-2"
              />
              <div>
                <button
                  type="button"
                  onClick={() => setShowSecret((v) => !v)}
                  aria-expanded={showSecret}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-bold text-muted hover:text-ink"
                >
                  {showSecret ? (
                    <>
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                      پنهان‌کردن کلید دستی
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      نمایش کلید دستی (مراقب اشتراک‌گذاری صفحه باشید)
                    </>
                  )}
                </button>
                {showSecret && (
                  <p className="mt-2 rounded-lg bg-surface p-2 text-[11px] text-ink">
                    <code dir="ltr" className="select-all font-mono">
                      {enrollData.secret}
                    </code>
                  </p>
                )}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="admin-totp-code" className="mb-1 block text-xs font-bold text-muted">
              کد ۶ رقمی برنامه احراز هویت:
            </label>
            <input
              id="admin-totp-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              dir="ltr"
              maxLength={9}
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123 456"
              className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-center font-mono text-lg tracking-widest"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] w-full rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-60 dark:text-paper"
          >
            {submitting ? "در حال بررسی کد..." : "تأیید و ورود به پنل مدیر"}
          </button>
        </form>
      )}

      {status && (
        <p
          role={isError ? "alert" : "status"}
          aria-live="polite"
          className={`rounded-xl border p-3 text-xs font-bold ${
            isError
              ? "border-amber/40 bg-amber/10 text-amber"
              : "border-brand/40 bg-brand/10 text-brand"
          }`}
        >
          {status}
        </p>
      )}
    </div>
  );
}
