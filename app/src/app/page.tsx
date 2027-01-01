import Link from "next/link";
import { BookOpen, GraduationCap, Lock, ShieldCheck, Sparkles, Timer } from "lucide-react";

const SAMPLE_MODULES = [
  { title: "بانک سؤال ۸ نوعی", desc: "گزینه‌ای، تشریحی، تصویری، درست/غلط، جای خالی، وصل‌کردنی، ترتیب‌چینی و نقطه‌گذاری", locked: true },
  { title: "فلش‌کارت مرور فاصله‌دار", desc: "الگوریتم هوشمند SM-2 + ساخت فلش‌کارت شخصی از اشتباهات خودت", locked: true },
  { title: "حریف سایه و مسابقه آنلاین", desc: "رقابت با رکورد هم‌کلاسی‌ها حتی با اینترنت ضعیف + رقابت زنده کلاسی", locked: true },
  { title: "بخش شب امتحان", desc: "خلاصه دقیق برگرفته از جزوه، نکات طلایی، سؤال‌های مهم و اشتباهات رایج", locked: true },
];

export default function HomePage() {
  return (
    <div className="min-h-screen pb-20 md:pb-10">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white dark:text-paper">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <p className="text-base font-extrabold leading-tight">دفتر مطالعه</p>
              <p className="text-xs text-muted">پلتفرم دقیق جزوه، آزمون و مرور</p>
            </div>
          </div>
          <nav className="flex items-center gap-2">
            <Link
              href="/professor/login"
              className="rounded-xl border border-line px-3 py-2 text-xs font-medium text-muted hover:text-ink min-h-[44px] inline-flex items-center"
            >
              ورود اساتید
            </Link>
            <Link
              href="/auth/login"
              className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white dark:text-paper min-h-[44px] inline-flex items-center"
            >
              ورود دانشجو
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 space-y-12">
        <section className="rounded-3xl border border-line bg-surface p-6 md:p-10">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-progress">
            <Sparkles className="h-4 w-4" />
            ساختار دانشگاهی: رشته ← ترم ← درس ← فصل
          </p>
          <h1 className="mt-3 text-3xl font-extrabold leading-snug md:text-4xl">
            هر جزوه، دقیقاً با منبع و صفحه؛ بدون شلوغی و بدون حواس‌پرتی
          </h1>
          <p className="mt-4 max-w-2xl text-base text-muted">
            حساب کاربری بسازید، ساختار همه رشته‌ها، ترم‌ها و امکانات مطالعه را ببینید و پس از فعال‌سازی اشتراک هر درس توسط مدیر، به کل بانک سؤال، فلش‌کارت و شب امتحان آن درس دسترسی پیدا کنید.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/auth/register"
              className="rounded-2xl bg-brand px-6 py-3 text-sm font-bold text-white dark:text-paper min-h-[44px] inline-flex items-center"
            >
              ساخت حساب دانشجویی رایگان
            </Link>
            <Link
              href="/professor/register"
              className="rounded-2xl border border-line bg-paper px-5 py-3 text-sm font-bold text-ink min-h-[44px] inline-flex items-center gap-2"
            >
              <GraduationCap className="h-4 w-4" />
              ثبت‌نام استاد با کد تأیید
            </Link>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold">پیش‌نمایش امکانات مطالعه</h2>
            <span className="inline-flex items-center gap-1 text-xs text-amber font-bold">
              <Lock className="h-3.5 w-3.5" />
              بازشدن هر درس پس از فعال‌سازی اشتراک
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {SAMPLE_MODULES.map((m) => (
              <div key={m.title} className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold">{m.title}</h3>
                  <span className="rounded-lg bg-paper px-2.5 py-1 text-xs text-muted border border-line">
                    پیش‌نمایش
                  </span>
                </div>
                <p className="mt-2 text-sm text-muted">{m.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-line bg-surface p-5 flex gap-3">
            <ShieldCheck className="h-6 w-6 text-progress shrink-0 mt-1" />
            <div>
              <h3 className="font-bold">فقط از منبع واقعی جزوه</h3>
              <p className="text-sm text-muted mt-1">
                زیر هر درس‌نامه، سؤال و فلش‌کارت، شماره صفحه و بخش دقیق جزوه درج می‌شود و موارد نامطمئن با هشدار مشخص هستند.
              </p>
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-5 flex gap-3">
            <Timer className="h-6 w-6 text-amber shrink-0 mt-1" />
            <div>
              <h3 className="font-bold">برنامه مرور، روزشمار و حالت تمرکز</h3>
              <p className="text-sm text-muted mt-1">
                نمای «امروز» فقط سه کار مهم روز را نشان می‌دهد تا بدون سردرگمی برای امتحان آماده شوید.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
