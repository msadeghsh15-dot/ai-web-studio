# اتاق ۳: معماری بک‌اند و دیتابیس (Backend)

## مقایسه پیشنهادهای تیم (راند ۱ کامل شد)
| عضو تیم | معماری API و احراز هویت | دیتابیس و مدل داده | ریسک‌ها و نقد متقابل |
|---|---|---|---|
| **Muse** | جداسازی نقش از `profiles`؛ کد هش‌شده استاد + تأیید مدیر؛ باکت خصوصی Storage؛ تصحیح ۱۰۰٪ سمت سرور | جدول `staging` برای JSON + تاریخچه نسخه سؤال + خروجی رمزگذاری‌شده | ۳ چالش امنیتی RLS و برنامه خروج از Supabase |
| **Gemini** | اثبات SQL برای `user_roles`، `course-assets` Signed URL و تفکیک `question_prompts`/`question_keys` + برنامه Zero Lock-in | ۲۵ جدول استاندارد PostgreSQL (بدون وابستگی اختصاصی) | پاسخ کامل به هر ۳ چالش Muse و پذیرش اصلاحات Manus |
| **Manus** | RPC اتمیک برای قفل تک‌نشست و مصرف کد استاد؛ الزام `aal2` (2FA) در RLS/سرور؛ `GRANT` صریح کنار RLS؛ Broadcast/Presence خصوصی برای مسابقه | اصلاح شمارش جداول + افزودن `user_notes`، `enrollment_requests`، `battle_participants`، `battle_answers`، `admin_audit_logs`؛ بازه نیمه‌باز UTC (`<=` و `<`) | کشف تناقض شمارش جداول، Race Condition ورود و کد دعوت، و Formula Injection در CSV/Excel |

## جمع‌بندی نهایی بک‌اند
**قفل‌شده در `ADR-03` و `ADR-04`:** ۲۵ جدول با DDL کامل، RLS و تست منفی پیش از توسعه UI.
