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

export async function logAdminAudit(
  supabase: Awaited<ReturnType<typeof createServerSupabase>>,
  adminId: string,
  action: string,
  targetTable: string,
  targetId: string | null,
  details: Record<string, unknown> = {}
) {
  await supabase.from("admin_audit_logs").insert({
    admin_id: adminId,
    action,
    target_table: targetTable,
    target_id: targetId,
    details,
  });
}
