# 06 — نقشه وظایف و وضعیت تیم (Gemini × Muse × Manus)

## وضعیت فعلی: فاز ۲.۵ تکمیل و بیلد سبز تأیید شد (`v0.2.5`)
- [x] **فاز ۱:** قفل معماری (`ADR-01` تا `ADR-05`) با اجماع کامل Gemini × Muse × Manus
- [x] **فاز ۲.۱:** دیتابیس ۲۵ جدولی + RLS (`0001_initial_schema.sql`) + ۳ پنل ورود
- [x] **فاز ۲.۲:** پنل محرمانه مدیر (۵ تب) + قالب و پرامپت JSON
- [x] **فاز ۲.۳:** پنل استاد + گزارش ماهانه + خروجی CSV امن و چاپ PDF
- [x] **فاز ۲.۴:** محیط مطالعه دانشجو + کاتالوگ + تصحیح سمت سرور (`0002`)
- [x] **فاز ۲.۵ (رفع کامل بدهی‌های راند ۴ و ۵ Muse + بیلد سبز واقعی):**
  - ارتقای `next` از `15.1.0` (آسیب‌پذیری CVE-2025-66478) به `15.1.11` + افزودن `tsconfig.json` و `postcss.config.mjs`
  - **تأیید واقعی بیلد:** `npm run typecheck` (خروجی `0`) و `npm run build` (۱۴ مسیر، خروجی `0`)
  - **مهاجرت `0003_phase25_hardening_and_rpcs.sql`:**
    - حذف کامل افشای `correct_payload` از `grade_student_answer` + ثبت تلاش‌ها در `question_practice_attempts` + سقف ۵ تلاش در ساعت + پارس امن boolean/array
    - اصلاح `log_course_visit` به وقت `Asia/Tehran` + cooldown پنج‌دقیقه‌ای
    - افزودن `verify_active_session` و `revoke_active_session` و اعمال واقعی قفل تک‌دستگاهی در `middleware.ts`
    - گزارش ماهانه SQL-aggregated (`get_professor_monthly_report`) بدون سقف ۱۰۰۰ ردیف + موبایل ماسک‌شده (بدون ایمیل) + لاگ audit برای CSV
    - ورود گروهی اتمیک و ایدمپوتنت (`import_course_bundle_atomic`) + ثبت اتمیک سؤال استاد (`create_professor_question_atomic`)
    - ذخیره واقعی SM-2 در `flashcard_reviews` (`upsert_flashcard_review`) و رکورد واقعی حریف سایه (`get_shadow_benchmark`)
  - **اصلاح باگ‌های بحرانی کشف‌شده در کد:** اصلاح نام جدول `enrollments` به `course_enrollments` در کل پروژه، اصلاح ستون‌های `admin_audit_logs` (`actor_id`، `metadata`)، اصلاح نام پارامتر `p_session_token` در `/api/auth/session`
  - **امنیت و UX:** اجبار `aal2` پیش از واکشی داده‌های پنل مدیر، صف تأیید کامل هر ۴ جدول با صفحه‌بندی و بررسی وجود کلید، کد دعوت ۱۲۸بیتی، حذف `.or()` تزریق‌پذیر، بستن fail-open در `middleware.ts`، حذف ۳ لینک ۴۰۴ در `StudentBottomNav`، فیلتر واقعی رشته‌ها و سلسله‌مراتب رشته←ترم←درس و اکشن واقعی `requestCourseActivationAction` در کاتالوگ، رندر امن Markdown، برچسب‌های فارسی، `@media print` اختصاصی جدول و `aria-*` / `:focus-visible`.

## موارد باقی‌مانده نیازمند اقدام کاربر روی گیت‌هاب / Supabase
- [ ] **امنیت ریپو (تذکر Muse):** خصوصی کردن مخزن در GitHub Settings یا محدودسازی `sync-room.yml` به `if: github.actor == 'msadeghsh15-dot'` (ورک‌فلو برای امنیت خودش را از bundle بازنویسی نمی‌کند).
- [ ] **تست زنده روی Supabase:** اجرای ۳ مهاجرت `0001`، `0002` و `0003` + فایل تست `rls_security_tests.sql` روی یک پروژه واقعی Supabase و تست برش عمودی یک درس نمونه.
- [ ] **فاز ۳:** دریافت اولین جزوه از کاربر و تولید محتوای واقعی درس نمونه با منبع دقیق (`source_ref`).
