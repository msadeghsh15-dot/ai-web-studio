"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

/**
 * Revokes the active single-device session in DB via DELETE /api/auth/session,
 * clears the httpOnly cookie, signs out of Supabase, and redirects to login.
 */
export default function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } finally {
      router.push("/auth/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleLogout}
      className="no-print inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-paper px-3 text-xs font-bold text-muted hover:text-ink disabled:opacity-60"
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      {busy ? "در حال خروج..." : "خروج امن"}
    </button>
  );
}
