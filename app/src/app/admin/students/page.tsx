import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import LogoutButton from "@/components/LogoutButton";
import AdminSubNav from "@/components/AdminSubNav";
import AdminStudentsClient from "./AdminStudentsClient";

export const dynamic = "force-dynamic";

export default async function AdminStudentsPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?next=/admin/students");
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
          activeTab="students"
          title="مدیریت دانشجویان و اشتراک‌ها"
          subtitle="مشاهده اطلاعات کامل کاربران، فعال‌سازی و تمدید اشتراک‌ها، بررسی درخواست‌ها، مدت زمان فعالیت و نظارت امنیتی ضد اشتراک‌گذاری حساب."
        />
        <AdminStudentsClient />
      </main>
    </div>
  );
}
