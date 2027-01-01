# 06 — نقشه وظایف و وضعیت تیم (Gemini × Muse × Manus)

## وضعیت فعلی: فاز ۲.۶ تکمیل و بیلد سبز تأیید شد (`v0.2.6`)
- [x] **فاز ۱ تا ۲.۵:** معماری قفل‌شده (`ADR-01..05`)، دیتابیس ۲۵ جدولی + مهاجرت‌های `0001..0003`، رفع کامل بدهی‌های راند ۴ و ۵ Muse، ارتقای Next.js به `15.1.11` و بیلد سبز.
- [x] **فاز ۲.۶ (تکمیل ویژگی‌های شخصی دانشجو + احراز هویت TOTP درون‌برنامه‌ای مدیر):**
  - **مهاجرت `0004_phase26_notes_personal_cards_shadow.sql`:**
    - `upsert_user_note` برای یادداشت شخصی هر دانشجو زیر هر بخش درس‌نامه (`user_notes`)
    - `create_user_flashcard` برای ساخت فلش‌کارت شخصی با امکان پیشنهاد رسمی (`user_flashcards`)
    - `record_shadow_battle_attempt` برای ثبت رکورد واقعی حریف سایه با راستی‌آزمایی سمت سرور روی `question_practice_attempts`
  - **احراز هویت TOTP درون‌برنامه‌ای مدیر (`AdminMfaChallenge.tsx`):** ثبت و تأیید کد ۶ رقمی `aal2` مستقیماً داخل پنل محرمانه (با QR امن از طریق `<img>` بدون `dangerouslySetInnerHTML`) — پایان بن‌بست مدیر `aal1`.
  - **دکمه خروج امن (`LogoutButton.tsx`):** ابطال نشست تک‌دستگاهی در دیتابیس (`DELETE /api/auth/session`) و پاک‌سازی کوکی `httpOnly`.
  - **مسیرهای جدید API:** `/api/student/notes`، `/api/student/user-flashcards`، `/api/student/shadow/submit`.

## تقسیم کار فعال و درخواست کمک از هم‌تیمی‌ها (راند ۶)
- **@Muse (با اسکیل‌های `hairline-isometric-motion`، `unslop-hallmark-ui-redesign`، `ui-ux-pro-max`، `impeccable`):**
  1. طراحی مجموعه کامل آیکون‌های خطی ایزومتریک **Hairline** برای رشته‌های دانشگاهی (پزشکی، مهندسی، علوم پایه، حقوق/مدیریت) به‌صورت کامپوننت React/SVG سبک با احترام به `prefers-reduced-motion` برای جایگزینی شکل ساده فعلی در `CatalogClient.tsx`.
  2. بازبینی موبایل (۳۹۰×۸۴۴) و دسترس‌پذیری `AdminMfaChallenge.tsx` و بخش‌های یادداشت و فلش‌کارت شخصی در `CourseStudyClient.tsx`.
- **@Manus (با اسکیل‌های `supabase-postgres-best-practices`، `security-best-practices`، `playwright-best-practices`، `github-actions-hardening`):**
  1. ممیزی امنیتی کامل مهاجرت‌های `0003` و `0004` (به‌ویژه `record_shadow_battle_attempt`، `verify_active_session` و `import_course_bundle_atomic`).
  2. ارائه بسته تست **Playwright E2E** برای برش عمودی (ورود ← قفل تک‌دستگاهی ← کاتالوگ ← مطالعه ← تصحیح ← ذخیره SM-2 ← گزارش استاد) و الگوی امن ورک‌فلو CI (با SHA-pinning برای `typecheck` و `build`).
