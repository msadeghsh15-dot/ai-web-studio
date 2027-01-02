"use client";

import { useCallback, useEffect, useState } from "react";
import AccordionSection from "@/components/AccordionSection";
import { Check, KeyRound, Loader2, PlusCircle, RefreshCw, Trash2 } from "@/components/AppIcon";

type InviteRow = {
  id: string;
  professor_label: string;
  bound_email: string | null;
  bound_phone: string | null;
  expires_at: string;
  used_at: string | null;
  revoked_at: string | null;
  attempts_used: number;
  max_attempts: number;
  created_at: string;
};

function formatDateFa(iso: string): string {
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function getInviteStatus(row: InviteRow): { label: string; tone: string } {
  if (row.used_at) {
    return {
      label: "استفاده شده",
      tone: "bg-brand/12 text-brand border-brand/25",
    };
  }
  if (row.revoked_at) {
    return {
      label: "لغو شده",
      tone: "bg-rose-500/12 text-rose-700 border-rose-500/25",
    };
  }
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    return {
      label: "منقضی شده",
      tone: "bg-amber-500/12 text-amber-800 border-amber-500/25",
    };
  }
  return {
    label: "فعال (آماده استفاده)",
    tone: "bg-emerald-500/12 text-emerald-800 border-emerald-500/25",
  };
}

export default function ProfessorInviteCodesPanel() {
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [label, setLabel] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [validDays, setValidDays] = useState(7);
  const [rawCode, setRawCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadInvites = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/professors/invites", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setInvites(data.invites ?? []);
      }
    } catch {
      // silent refresh failure
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInvites();
  }, [loadInvites]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFeedback(null);
    setRawCode(null);
    setCopied(false);

    try {
      const res = await fetch("/api/admin/professors/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          professorLabel: label,
          boundEmail: email,
          boundPhone: phone,
          validDays,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message || "ساخت کد دعوت ناموفق بود.");
        return;
      }
      setRawCode(data.rawCode);
      setFeedback(data.message);
      setLabel("");
      setEmail("");
      setPhone("");
      await loadInvites();
    } catch {
      setError("خطا در ارتباط با سرور.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(id: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/professors/invites?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message || "لغو کد دعوت ناموفق بود.");
        return;
      }
      setFeedback("کد دعوت لغو شد.");
      await loadInvites();
    } catch {
      setError("خطا در لغو کد دعوت.");
    } finally {
      setBusy(false);
    }
  }

  async function copyCode() {
    if (!rawCode) return;
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const activeCount = invites.filter(
    (r) => !r.used_at && !r.revoked_at && new Date(r.expires_at).getTime() > Date.now()
  ).length;

  return (
    <AccordionSection
      title="کد دعوت یک‌بارمصرف استاد"
      subtitle="صدور، کپی و لغو کدهای رمزنگاری‌شده ۱۲۸-بیتی برای ثبت‌نام اساتید جدید"
      badge={`${activeCount.toLocaleString("fa-IR")} کد فعال`}
      badgeTone={activeCount > 0 ? "emerald" : "neutral"}
      defaultOpen={false}
      headerRight={
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void loadInvites();
          }}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface/80 text-ink hover:border-brand/40"
          aria-label="بروزرسانی لیست کدها"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      }
    >
      <form onSubmit={handleGenerate} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-xs font-bold text-ink">
          <span>نام یا برچسب استاد *</span>
          <input
            type="text"
            required
            minLength={2}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="مثلاً دکتر محمدی - ایمنی"
            className="w-full rounded-xl border border-line bg-surface/90 px-3 py-2.5 text-sm font-normal text-ink outline-none focus:border-brand"
          />
        </label>

        <label className="space-y-1 text-xs font-bold text-ink">
          <span>محدود به ایمیل (اختیاری)</span>
          <input
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="prof@qums.ac.ir"
            className="w-full rounded-xl border border-line bg-surface/90 px-3 py-2.5 text-sm font-normal text-ink outline-none focus:border-brand"
          />
        </label>

        <label className="space-y-1 text-xs font-bold text-ink">
          <span>محدود به موبایل (اختیاری)</span>
          <input
            type="tel"
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0912xxxxxxx"
            className="w-full rounded-xl border border-line bg-surface/90 px-3 py-2.5 text-sm font-normal text-ink outline-none focus:border-brand"
          />
        </label>

        <div className="flex items-end gap-2">
          <label className="w-24 shrink-0 space-y-1 text-xs font-bold text-ink">
            <span>اعتبار (روز)</span>
            <input
              type="number"
              min={1}
              max={90}
              value={validDays}
              onChange={(e) => setValidDays(Number(e.target.value) || 7)}
              className="w-full rounded-xl border border-line bg-surface/90 px-3 py-2.5 text-sm font-normal text-ink outline-none focus:border-brand"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-extrabold text-white transition-transform duration-150 active:scale-[0.98] disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlusCircle className="h-4 w-4" />}
            ساخت کد
          </button>
        </div>
      </form>

      {rawCode && (
        <div
          role="status"
          className="mt-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
                <KeyRound className="h-4 w-4" />
                کد یک‌بارمصرف جدید (فقط همین یک بار نمایش داده می‌شود):
              </p>
              <code
                dir="ltr"
                className="block break-all rounded-xl bg-surface/90 px-3 py-2 font-mono text-sm font-extrabold tracking-wide text-ink border border-line"
              >
                {rawCode}
              </code>
            </div>
            <button
              type="button"
              onClick={copyCode}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-800"
            >
              {copied ? <Check className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}
              {copied ? "کپی شد!" : "کپی کد"}
            </button>
          </div>
        </div>
      )}

      {feedback && !rawCode && (
        <p role="status" className="mt-3 rounded-xl border border-brand/30 bg-brand/8 px-3 py-2 text-xs font-bold text-brand">
          {feedback}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-200">
          {error}
        </p>
      )}

      {invites.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-extrabold text-muted">کدهای صادرشده اخیر</p>
          <div className="divide-y divide-line/60 overflow-hidden rounded-2xl border border-line bg-surface/65">
            {invites.slice(0, 15).map((row) => {
              const st = getInviteStatus(row);
              const canRevoke = !row.used_at && !row.revoked_at;
              return (
                <div
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-ink">{row.professor_label}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.tone}`}>
                        {st.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted">
                      انقضا: {formatDateFa(row.expires_at)}
                      {row.bound_email ? ` · ایمیل: ${row.bound_email}` : ""}
                      {row.bound_phone ? ` · موبایل: ${row.bound_phone}` : ""}
                    </p>
                  </div>
                  {canRevoke && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRevoke(row.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      لغو کد
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </AccordionSection>
  );
}
