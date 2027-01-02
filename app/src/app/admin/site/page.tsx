import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import LogoutButton from "@/components/LogoutButton";
import AdminSubNav from "@/components/AdminSubNav";
import AdminSiteClient from "./AdminSiteClient";

export const dynamic = "force-dynamic";

export default async function AdminSitePage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?next=/admin/site");
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRow?.role !== "admin") {
    redirect("/catalog");
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader rightSlot={<LogoutButton />} />
      <main id="main-content" className="mx-auto max-w-6xl space-y-6 px-4 pb-20 pt-6 md:px-6">
        <AdminSubNav
          activeTab="site"
          title="مدیریت کامل سایت، ساختار آموزشی و اعلان‌ها"
          subtitle="افزودن، ویرایش و حذف رشته‌ها، ترم‌ها، دروس و فصل‌ها، بارگذاری انواع جزوات PDF، مدیریت بخش‌های درسی، ویرایش متن‌های سایت و انتشار اعلان همگانی."
        />
        <AdminSiteClient />
      </main>
    </div>
  );
}
