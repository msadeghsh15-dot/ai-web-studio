"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "@/components/AppIcon";
import { createClient } from "@/lib/supabase/client";

/**
 * Revokes the active single-device session in DB via DELETE /api/auth/session,
 * signs out of Supabase Auth on the client, and surfaces any revocation failure honestly.
 */
export default function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleLogout() {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/session", { method: "DELETE" });
      if (!res.ok) {
        setErrorMsg("ابطال نشست سرور کامل نشد؛ دوباره تلاش کنید.");
        setBusy(false);
        return;
      }
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/auth/login");
      router.refresh();
    } catch {
      setErrorMsg("خطا در ارتباط با سرور هنگام خروج.");
      setBusy(false);
    }
  }

  return (
    <div className="no-print inline-flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={handleLogout}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-paper px-3 text-xs font-bold text-muted motion-safe:transition-colors hover:text-ink disabled:opacity-60"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        {busy ? "در حال خروج..." : "خروج امن"}
      </button>
      {errorMsg && (
        <span role="alert" aria-live="polite" className="text-[11px] font-bold text-amber">
          {errorMsg}
        </span>
      )}
    </div>
  );
}
