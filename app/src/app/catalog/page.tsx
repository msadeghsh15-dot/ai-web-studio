import Link from "next/link";
import { Lock, Unlock } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import StudentBottomNav from "@/components/StudentBottomNav";

export default async function CatalogPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: majors }, { data: courses }, enrollmentsRes] = await Promise.all([
    supabase.from("majors").select("id, title").eq("status", "published").order("sort_order"),
    supabase
      .from("courses")
      .select("id, title, description, price_label, section_types, semester_id")
      .eq("status", "published")
      .order("sort_order"),
    user
      ? supabase
          .from("enrollments")
          .select("course_id, starts_at, expires_at, revoked_at")
          .eq("user_id", user.id)
      : Promise.resolve({ data: [] }),
  ]);

  const now = Date.now();
  const activeMap = new Map<string, string>();
  for (const en of enrollmentsRes.data ?? []) {
    if (
      !en.revoked_at &&
      new Date(en.starts_at).getTime() <= now &&
      now < new Date(en.expires_at).getTime()
    ) {
      activeMap.set(en.course_id, en.expires_at);
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 pb-24 pt-8">
      <header className="rounded-3xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-extrabold">کاتالوگ دروس و رشته‌ها</h1>
        <p className="mt-1 text-sm text-muted">
          می‌توانی تمام دروس، فصل‌ها و امکانات هر درس را ببینی؛ پس از فعال‌سازی اشتراک زمان‌دار توسط مدیر، قفل درس برای تو باز می‌شود.
        </p>
        {majors && majors.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {majors.map((m) => (
              <span
                key={m.id}
                className="rounded-full border border-line bg-canvas px-3 py-1 text-xs font-bold"
              >
                {m.title}
              </span>
            ))}
          </div>
        )}
      </header>

      {!courses || courses.length === 0 ? (
        <div className="rounded-3xl border border-line bg-surface p-8 text-center text-sm text-muted">
          هنوز درسی منتشر نشده است. به محض افزودن و تأیید اولین درس در پنل مدیر، اینجا نمایش داده می‌شود.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {courses.map((course) => {
            const expiresAt = activeMap.get(course.id);
            const isUnlocked = Boolean(expiresAt);
            return (
              <article
                key={course.id}
                className="flex flex-col justify-between rounded-3xl border border-line bg-surface p-5"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold">{course.title}</h2>
                    {isUnlocked ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <Unlock className="h-3.5 w-3.5" /> فعال تا{" "}
                        {new Date(expiresAt!).toLocaleDateString("fa-IR")}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                        <Lock className="h-3.5 w-3.5" /> پیش‌نمایش قفل‌شده
                      </span>
                    )}
                  </div>
                  {course.description && (
                    <p className="text-sm text-muted">{course.description}</p>
                  )}
                  {course.price_label && (
                    <p className="text-xs font-bold text-brand">{course.price_label}</p>
                  )}
                </div>

                <div className="mt-4 pt-3">
                  {isUnlocked ? (
                    <Link
                      href={`/student/course/${course.id}`}
                      className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white"
                    >
                      ورود به محیط مطالعه درس
                    </Link>
                  ) : (
                    <Link
                      href={user ? `/student/course/${course.id}` : "/auth/register"}
                      className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-line bg-canvas px-4 text-sm font-bold"
                    >
                      {user ? "مشاهده سرفصل‌ها و درخواست فعال‌سازی" : "ثبت‌نام برای مشاهده جزئیات"}
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <StudentBottomNav />
    </main>
  );
}
