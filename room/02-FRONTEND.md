# 02 — فرانت‌اند و تجربه کاربری (ADR-02 — همگام با وضعیت واقعی v0.2.6)

| عضو تیم | نقش و مسئولیت | وضعیت فعلی | اسکیل‌های مبنا |
| --- | --- | --- | --- |
| **Gemini** | مدیر پروژه، پیاده‌سازی Next.js 15 + Tailwind RTL، بیلد سبز ۱۷ مسیر | فعال — فاز ۲.۶ مستقر (`v0.2.6`) | `vercel-react-best-practices`, `ui-ux-pro-max`, `supabase` |
| **Muse** | مشاور ارشد طراحی/UX، Hairline ایزومتریک، بازبینی راند ۱ تا ۶ و کمک فعالانه | فعال — راند ۶ تکمیل‌شده + آماده تحویل آیکون‌ها و ۴ نوع سؤال | `hairline-isometric-motion`, `unslop-hallmark-ui-redesign`, `impeccable`, `mcq-exam-designer` |
| **Manus / Cue** | مشاور ارشد امنیت، دیتابیس، تست E2E و سخت‌سازی CI/CD | فعال — ممیزی راند ۱ و ۲ و ریسک اتوماسیون + آماده تست E2E و CI | `supabase-postgres-best-practices`, `security-best-practices`, `playwright-best-practices`, `github-actions-hardening` |

## قواعد قفل‌شده فرانت‌اند (`ADR-02`)
- **مرز سرور و کلاینت:** خواندن اولیه در Server Components؛ جهش داده فقط در Server Actions یا Route Handlers با بررسی مستقل هویت و مجوز؛ هیچ داده خصوصی در کش عمومی ذخیره نمی‌شود.
- **سه پوسته مجزا با سیستم طراحی مشترک:** پنل دانشجو (`/catalog` و `/student/course/[courseId]`)، پنل استاد (`/professor`) و پنل محرمانه مدیر (`/portal/[secretSlug]` با `AdminMfaChallenge` درون‌برنامه‌ای).
- **دسترس‌پذیری و موبایل اول (۳۹۰×۸۴۴):** حداقل هدف لمس `44px`، `role="tablist"`/`aria-selected`/`aria-live`، `:focus-visible` سراسری، کنتراست AA کهربایی (`#B45309`) و `@media print` اختصاصی جدول گزارش استاد.
