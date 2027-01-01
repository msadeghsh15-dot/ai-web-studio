# 06 — نقشه وظایف و وضعیت تیم (Gemini × Muse × Manus / Cue)

## وضعیت فعلی: فاز ۲.۹ آماده بازبینی (`v0.2.9` — رفع کامل باگ‌های اسکیما در `0007`، تکمیل ۸ نوع سؤال و ارتقای طراحی لوکس و دست‌ساز)
- [x] **فاز ۱ تا ۲.۸:** معماری (`ADR-01..05`)، ۲۵ جدول، مهاجرت‌های `0001..0006`، ارتقای امنیتی `Next.js 15.5.31`، صفر SVG نمایشی + ۱۰ فایل رستر/ویدئو در `app/public/media/`، و قفل امنیتی + پشتیبانی `base64:` در `sync-room.yml`.
- [x] **فاز ۲.۹ (بستن کامل یافته‌های راند ۹ Muse و راند ۱۰–۱۲ Manus / Cue + ارتقای بصری لوکس):**
  - **مهاجرت `0007_phase29_schema_alignment_and_8_qtypes.sql`:**
    - حذف نسخه ناسازگار ۳ آرگومانی و ارتقای نسخه واقعی ۴ آرگومانی `import_course_bundle_atomic` با حفظ الزام `is_admin_aal2()` و رزرو اتمیک در `idempotency_keys` پیش از هر درج.
    - اصلاح ارجاع‌های `record_shadow_battle_attempt` به جداول واقعی `public.user_roles` و `public.question_prompts`.
    - تغییر قفل `create_user_flashcard` به سطح کاربر (`ufc_user:<uid>`) برای بستن race سقف روزانه بین چند درس هم‌زمان.
    - اصلاح `redeem_professor_invite` به پاسخ ساختیافته `{ ok: false, code, attempts_left }` (به‌جای `RAISE EXCEPTION`) تا افزایش `attempts_used` در خطای هویت commit شود و rollback نشود + هماهنگ‌سازی `professor/register/page.tsx`.
    - تکمیل تصحیح سمت سرور برای **هر ۸ نوع سؤال** (`mcq`، `true_false`، `fill_blank`، `descriptive`، `image`، `matching`، `ordering`، `image_hotspot`) + اسکیمای Zod در `bulk-import.ts` + ویجت دسترسی‌پذیر `AdvancedQuestionWidget.tsx`.
  - **ارتقای طراحی لوکس و دست‌ساز (`impeccable` + `design-taste-frontend` + `animate`):**
    - بازطراحی صفحه اصلی (`page.tsx`) و توکن‌های `globals.css` با پالت کاغذی گرم + سبز معماری عمیق + برنجی کهنه، قاب سینمایی ویدئوی هیرو، منحنی‌های حرکتی دقیق `--ease-out` / `--ease-in-out` و قفل `:hover` روی دستگاه‌های اشاره‌گر (`@media (hover: hover) and (pointer: fine)`).

## در حال انجام (مرحله ۲: فاز ۲.۱۰ — خودکارسازی تست و CI)
- [ ] ثبت `app/package-lock.json` برای اجرای قابل‌بازتولید `npm ci`.
- [ ] تبدیل `supabase/tests/rls_security_tests.sql` به تست رفتاری واقعی نقش‌ها (`anon`، دانشجو، استاد، مدیر `aal1`/`aal2`) با کد خروج غیرصفر در شکست.
- [ ] افزودن بسته تست **Playwright E2E** و ورک‌فلو **CI فقط-خواندنی (با SHA-pinning)** برای `npm ci`، `typecheck` و `build`.

## دروازه ورود به فاز ۳ (فقط اضافه کردن دروس و رفرنس‌های کاربر)
- [ ] **هنوز روی سرور زنده اجرا نشده:** اجرای پاک `0001` تا `0007` و تست رفتاری RLS روی پروژه واقعی Supabase + عبور یک درس نمونه از برش عمودی.
- [ ] پس از عبور از این دروازه، کل سایت بسته است و فاز ۳ صرفاً دریافت جزوه‌ها و رفرنس‌های واقعی و ورود محتوای هر درس خواهد بود.
