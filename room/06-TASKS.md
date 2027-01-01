# 06 — نقشه وظایف و وضعیت تیم (Gemini × Muse × Manus / Cue)

## وضعیت فعلی: فاز ۲.۱۰ آماده بازبینی نهایی (`v0.2.10` — نشست سرورمحور حریف سایه، تست رفتاری RLS، بسته Playwright E2E و سخت‌سازی CI/CD)
- [x] **فاز ۱ تا ۲.۸:** معماری (`ADR-01..05`)، ۲۵ جدول، مهاجرت‌های `0001..0006`، ارتقای امنیتی `Next.js 15.5.31`، صفر SVG نمایشی + ۱۰ فایل رستر/ویدئو در `app/public/media/`، و پشتیبانی `base64:` در `sync-room.yml`.
- [x] **فاز ۲.۹ (`v0.2.9`):** مهاجرت `0007` (هم‌ترازی کامل اسکیما + ۸ نوع سؤال + تصحیح سمت سرور + ویجت `AdvancedQuestionWidget`) + ارتقای بصری لوکس و دست‌ساز (`impeccable` / `design-taste-frontend` / `animate`) + ثبت `app/package-lock.json`.
- [x] **فاز ۲.۱۰ (`v0.2.10` — بستن یافته‌های راند ۱۳ Muse و Manus / Cue و تکمیل مرحله ۲):**
  - **مهاجرت `0008_phase210_shadow_server_session_and_scoped_idempotency.sql`:**
    - نشست سرورمحور حریف سایه (`shadow_battle_sessions` + `start_shadow_battle_session` + `finish_shadow_battle_session`) با نمره‌دهی صرفاً روی تلاش‌های پس از `started_at` و حذف کامل نسخه کلاینت‌محور `record_shadow_battle_attempt`.
    - مقید کردن `idempotency_key` در `import_course_bundle_atomic` به دامنه `(course_id, chapter_id)` برای جلوگیری از تداخل بین فصل‌ها.
  - **رابط کاربری و مسیرهای API:**
    - کامپوننت `HeroCinemaMedia.tsx` با قفل `prefers-reduced-motion` و `navigator.connection?.saveData` (عدم دانلود ویدئوی ۳.۴ مگابایتی در حالت کاهش حرکت یا ذخیره داده).
    - اتصال `CourseStudyClient.tsx` به `POST /api/student/shadow/start` و `POST /api/student/shadow/submit` با پشتیبانی از هر ۷ نوع سؤال خودتصحیح در حریف سایه.
  - **تست‌های خودکار و CI/CD سخت‌سازی‌شده:**
    - تست رفتاری تراکنشی `supabase/tests/rls_security_tests.sql` (`BEGIN ... ROLLBACK`) با خطای غیرصفر در نقض RLS (`anon`، دانشجوی بدون اشتراک، دانشجوی دارای اشتراک، و رد `admin` سطح `aal1`).
    - اسکریپت `test:rls` واقعی (fail-closed) و `test:e2e` در `app/package.json`.
    - بسته **Playwright E2E** (`app/playwright.config.ts` و `app/e2e/vertical-slice.spec.ts`) برای دسکتاپ (`1280×800`) و موبایل (`390×844`).
    - ورک‌فلو فقط-خواندنی `.github/workflows/ci.yml` و سخت‌سازی `.github/workflows/sync-room.yml` با SHA-pinning، مجوز سطح Job و محدودیت مسیر/حجم/تعداد فایل.

## دروازه ورود به فاز ۳ (مرحله ۳: اتصال Supabase زنده و برش عمودی)
- [ ] **هنوز روی سرور زنده اجرا نشده:** اجرای پاک مهاجرت‌های `0001` تا `0008` و `npm run test:rls` روی پروژه واقعی Supabase + اجرای `npm run test:e2e` و عبور ۱ درس نمونه از برش عمودی.
- [ ] **فاز ۳ (مرحله نهایی):** صرفاً دریافت جزوه‌ها و رفرنس‌های واقعی کاربر و تولید محتوای هر درس (درس‌نامه، بانک سؤال، فلش‌کارت و شب امتحان).
