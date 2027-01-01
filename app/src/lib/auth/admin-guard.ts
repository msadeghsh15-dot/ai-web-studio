import { createServerSupabase } from "@/lib/supabase/server";

export type AdminGuardResult =
  | {
      ok: true;
      supabase: Awaited<ReturnType<typeof createServerSupabase>>;
      userId: string;
      aal: string;
    }
  | {
      ok: false;
      code: "UNAUTHENTICATED" | "FORBIDDEN" | "MFA_REQUIRED";
      message: string;
    };

/**
 * Verifies authenticated admin user + mandatory aal2 (TOTP 2FA)
 * matching ADR-03 & RLS policy is_admin_aal2().
 */
export async function requireAdminAal2(): Promise<AdminGuardResult> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      message: "ابتدا با حساب مدیر وارد شوید.",
    };
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRow?.role !== "admin") {
    return {
      ok: false,
      code: "FORBIDDEN",
      message: "دسترسی غیرمجاز.",
    };
  }

  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const currentLevel = aalData?.currentLevel ?? "aal1";

  if (currentLevel !== "aal2") {
    return {
      ok: false,
      code: "MFA_REQUIRED",
      message:
        "برای انجام عملیات مدیریتی، تأیید دومرحله‌ای (2FA / TOTP) الزامی است.",
    };
  }

  return {
    ok: true,
    supabase,
    userId: user.id,
    aal: currentLevel,
  };
}

/**
 * Writes to public.admin_audit_logs matching exact 0001_initial_schema columns (actor_id, metadata).
 */
export async function logAdminAudit(
  supabase: Awaited<ReturnType<typeof createServerSupabase>>,
  actorId: string,
  action: string,
  targetTable: string,
  targetId: string | null,
  metadata: Record<string, unknown> = {}
) {
  const { error } = await supabase.from("admin_audit_logs").insert({
    actor_id: actorId,
    action,
    target_table: targetTable,
    target_id: targetId,
    metadata,
  });
  if (error) {
    console.error("[audit-log] insert failed:", error.code);
  }
}
