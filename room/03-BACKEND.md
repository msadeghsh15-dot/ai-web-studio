# اتاق ۳: معماری بک‌اند و دیتابیس (Backend — نسخه ۲)

## مقایسه پیشنهادهای تیم
| عضو تیم | معماری API و احراز هویت | دیتابیس و مدل داده | ریسک‌ها و نقد متقابل |
|---|---|---|---|
| **Muse** | در انتظار راند ۱ | در انتظار راند ۱ | — |
| **Gemini** | Supabase Auth (`@supabase/ssr`) + ۳ جریان مجزا (دانشجو، استاد با کد یک‌بارمصرف، ادمین مخفی + 2FA) + Middleware قفل تک‌دستگاهی (`active_sessions`) + Realtime برای مسابقه آنلاین | ۱۸ جدول نرمال‌شده در Postgres شامل `majors -> semesters -> courses -> chapters -> study_sections`، `course_enrollments (starts_at/expires_at)`، `professor_invite_codes`، `professor_courses`، `course_access_logs` و `battle_rooms` | ریسک ۱: دور زدن قفل اشتراک از طریق DevTools ← راهکار: بررسی `course_enrollments` مستقیم داخل Supabase RLS. ریسک ۲: شلوغ شدن لاگ ورودهای ماهانه ← راهکار: ثبت روزانه ۱ رکورد یکتا (`UNIQUE(user_id, course_id, access_date)`) برای سرعت بالا در گزارش ماهانه استاد. |
| **Manus** | در انتظار راند ۱ | در انتظار راند ۱ | — |

## جمع‌بندی نهایی بک‌اند
*(پس از راند ۱ Muse و Manus و تأیید مدیر پروژه تکمیل می‌شود)*
