# اتاق ۳: معماری بک‌اند و دیتابیس (Backend)

## مقایسه پیشنهادهای تیم
| عضو تیم | معماری API و احراز هویت | دیتابیس و مدل داده | ریسک‌ها و نقد متقابل |
|---|---|---|---|
| **Muse** | در انتظار راند ۱ | در انتظار راند ۱ | — |
| **Gemini** | Supabase Auth (`@supabase/ssr` با Cookie امن) + نقش کاربر در `app_metadata` و جدول `profiles`؛ Server Actions محافظت‌شده با چک نقش ادمین | PostgreSQL روی Supabase با ۱۲ جدول نرمال‌شده: `profiles`، `courses`، `chapters`، `study_sections`، `questions` (۶ نوع با `payload jsonb`)، `flashcards`، `flashcard_reviews` (SM-2)، `exam_attempts`، `exam_answers`، `exam_night_items`، `reminders`، `import_logs` | ریسک ۱: افشای پیش‌نویس‌ها یا پاسخ‌های صحیح به دانشجو قبل از پاسخ ← راهکار: RLS سخت‌گیرانه (`status = 'published'`) + بررسی پاسخ در Server Action. ریسک ۲: استفاده اشتباه از `user_metadata` در RLS ← راهکار: استفاده صرفاً از `app_metadata` / تابع امن `is_admin()` و `(select auth.uid()) = user_id`. |
| **Manus** | در انتظار راند ۱ | در انتظار راند ۱ | — |

## جمع‌بندی نهایی بک‌اند
*(پس از راند ۱ Muse و Manus و تأیید مدیر پروژه تکمیل می‌شود)*
