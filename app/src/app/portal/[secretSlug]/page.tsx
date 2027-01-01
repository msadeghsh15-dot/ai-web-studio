import { notFound } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function SecretAdminPortalPage({
  params,
}: {
  params: Promise<{ secretSlug: string }>;
}) {
  const { secretSlug } = await params;
  const expectedSlug = process.env.ADMIN_PORTAL_SLUG;

  // Cloak route completely: return 404 if slug is unset or mismatched
  if (!expectedSlug || secretSlug !== expectedSlug) {
    notFound();
  }

  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
        <div className="rounded-3xl border border-line bg-surface p-6">
          <h1 className="text-xl font-extrabold">ورود محرمانه مدیر کل</h1>
          <p className="mt-2 text-sm text-muted">
            ابتدا با حساب مدیر وارد شوید و تأیید دومرحله‌ای (2FA / TOTP) را فعال کنید. تمام عملیات مدیریتی در دیتابیس با شرط aal2 محافظت می‌شوند.
          </p>
        </div>
      </main>
    );
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRow?.role !== "admin") {
    notFound();
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 space-y-6">
      <div className="rounded-3xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-extrabold">پنل محرمانه مدیر کل</h1>
        <p className="mt-1 text-sm text-muted">
          مدیریت رشته/ترم/درس، فعال‌سازی اشتراک زمان‌دار دانشجویان، صدور کد یک‌بارمصرف استاد، صف تأیید پیش‌نویس و ورود JSON.
        </p>
      </div>
    </main>
  );
}
