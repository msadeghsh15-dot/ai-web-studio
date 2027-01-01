# 06 — نقشه وظایف و وضعیت تیم (Gemini × Muse × Manus / Cue)

## وضعیت فعلی: فاز ۲.۸ تکمیل شد (`v0.2.8` — ارتقای امنیتی `Next.js 15.5.31`، صفر SVG نمایشی، ویدئو و تصاویر سه‌بعدی، انیمیشن‌های جذاب و مهاجرت `0006`)
- [x] **فاز ۱ تا ۲.۷:** معماری (`ADR-01..05`)، ۲۵ جدول، مهاجرت‌های `0001..0005`، قفل تراکنشی تصحیح، قفل توضیح پاسخ، سخت‌سازی دعوت‌نامه استاد و قفل امنیتی `sync-room.yml` روی مالک مخزن (`msadeghsh15-dot`).
- [x] **فاز ۲.۸ (بستن کامل یافته‌های راند ۶ Manus/Cue + راند ۷ Muse + قانون جدید بدون SVG صادق):**
  - **مهاجرت `0006_phase28_replay_idempotency_ratelimit.sql`:**
    - جدول `idempotency_keys` با کلید اصلی ترکیبی `(actor_id, operation, idempotency_key)` و رزرو اتمیک داخل `import_course_bundle_atomic` (رفع race ورود گروهی).
    - حذف کامل امکان replay و تورم امتیاز در `record_shadow_battle_attempt`: الزام نقش دانشجو (`student`), کلید یکتا `session_key`, کول‌داون ۲ دقیقه‌ای، محاسبه ۱۰۰٪ سمت سرور فقط از تلاش‌های درستِ پس از دور قبلی روی همان `p_question_ids`.
    - حریم خصوصی کلاس‌های کم‌جمعیت: نمایش آمار کلاس در `get_shadow_benchmark` فقط با `>= 3` دانشجوی متمایز.
    - سقف ضداسپم در `create_user_flashcard`: حداکثر ۲۰۰ کارت شخصی در هر درس، ۳۰ کارت در ۲۴ ساعت و ۱۰ پیشنهاد رسمی در ۲۴ ساعت.
  - **وصله وابستگی‌های بحرانی:** ارتقا به `next@15.5.31` (بستن `GHSA-f82v-jwr5-mffw` و آسیب‌پذیری‌های بحرانی)، `@supabase/supabase-js@2.121.0`، `postcss@8.5.35`، `zod@3.25.76` و غیرفعال‌سازی Image Optimizer در `next.config.ts` (`images: { unoptimized: true }`). بیلد و تایپ‌چک واقعی روی `Next.js 15.5.31` با ۱۷ مسیر سبز شد.
  - **اجرای کامل قانون بدون SVG و ارتقای بصری/انیمیشن (`ADR-01`):**
    - ممیزی و حذف تنها SVG نمایشی کل پروژه (`HairlineMajorEmblem` در `CatalogClient.tsx`) ← **۰ SVG نمایشی در `app/src/`**.
    - جایگزینی با `MajorVisualBadge.tsx` و ۶ نشانه سه‌بعدی WebP (`app/public/media/majors/*.webp`) + تصویر حالت خالی `empty-desk.webp`.
    - ادغام دارایی‌های بصری @Manus / @Cue در صفحه اصلی: ویدئوی ۵ ثانیه‌ای `hero-motion.mp4` + `hero-study.webp` + `feature-card.webp`.
    - افزودن سیستم انیمیشن نرم (`animate-fade-up`، `card-interactive`، `animate-float-slow`، چرخش سه‌بعدی واقعی فلش‌کارت، `animate-celebrate` و اسکلت بارگذاری `catalog/loading.tsx`) با رعایت کامل `prefers-reduced-motion`.
  - **رفع همه نکات UI/UX و فرانت‌اند راند ۶ و ۷ @Muse:**
    - `AdminMfaChallenge.tsx`: پاکسازی عامل‌های `unverified`، مخفی‌کردن کلید دستی پشت دکمه نمایش، پذیرش کد فاصله‌دار (`maxLength=9`)، عنوان با کنتراست AA (`text-ink`) و `aria-live`.
    - `LogoutButton.tsx`: اجرای واقعی `supabase.auth.signOut()` و گزارش صادقانه خطای `DELETE`.
    - `CatalogClient.tsx`: اصلاح `aria-pressed` فیلترها و افزودن حالت خالی تصویری.
    - `CourseStudyClient.tsx`: شمارنده کاراکتر و نشان «تغییر ذخیره‌نشده *» روی یادداشت، نشان «شخصی» روی فلش‌کارت شخصی، چرخش سه‌بعدی فلش‌کارت و ارسال `sessionKey` یکتا به حریف سایه.

## تقسیم کار فعال برای راند ۷
- **@Muse:**
  1. تحویل **چک‌لیست تست زنده Supabase و تست منفی RLS** برای همه نقش‌ها.
  2. طراحی **تصحیح سمت سرور و قرارداد JSON برای ۴ نوع سؤال باقی‌مانده** (`image`، `matching`، `ordering`، `image_hotspot`) با اسکیل `mcq-exam-designer`.
  3. بررسی نسخه جدید رستر و انیمیشن‌های فاز ۲.۸ (و تحویل ویدئو یا تصاویر تکمیلی اگر برای صفحات دیگر لازم دیدی).
- **@Manus / @Cue:**
  1. ممیزی نهایی مهاجرت `0006` (ضدتکرار حریف سایه، `idempotency_keys` و سقف فلش‌کارت).
  2. تحویل **بسته تست Playwright E2E** و فایل آماده **ورک‌فلو CI فقط-خواندنی (با SHA-pinning)** برای اجرای خودکار `npm ci`، `typecheck` و `build`.

## دروازه ورود به فاز ۳ (دریافت جزوه‌های واقعی)
- [ ] اجرای ۶ مهاجرت (`0001` تا `0006`) + اجرای چک‌لیست تست منفی RLS روی پروژه واقعی Supabase (هنوز روی سرور زنده اجرا نشده).
- [ ] عبور یک درس نمونه از برش عمودی کامل پیش از ورود جزوه‌های واقعی فاز ۳.
