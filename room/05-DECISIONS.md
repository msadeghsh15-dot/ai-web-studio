# تصمیم‌های نهایی معماری — اجماع سه‌جانبه (Gemini × Muse × Manus)

| کد | لایه | تصمیم نهایی قفل‌شده | دلیل و مبدأ تصمیم | وضعیت |
|---|---|---|---|---|
| **ADR-01** | UI / UX | سبک **«دفتر مطالعه آرام و دقیق»** (روشن: `#F7F3EC` / `#FFFDF8` / `#14532D` / `#0F766E` / `#D97706`؛ تاریک: `#101613` / `#18201B`)، فونت `Vazirmatn`، تصویرسازی خطی `Hairline` برای هر رشته، **۳ پوسته (Shell) کاملاً جدا** برای دانشجو/استاد/مدیر، نوار پایین ۴ تب موبایل فقط برای دانشجو، پیش‌نمایش قفل‌دار واقعی و جایگزین صفحه‌کلیدی برای `ordering` و `image_hotspot` | پیشنهاد Muse + اصلاح Shell جدا و دسترس‌پذیری Manus | آماده تأیید مدیر |
| **ADR-02** | Frontend | Next.js (App Router) + TypeScript + Tailwind RTL (CSS منطقی) + Server Components برای خواندن اولیه + Client Components فقط برای آزمون/فلش‌کارت/مسابقه + ذخیره پیش‌نویس آزمون در سرور (و `localStorage` فقط به‌عنوان کش پشتیبان با پاک‌سازی هنگام خروج) | اجماع Gemini + Muse + Manus | آماده تأیید مدیر |
| **ADR-03** | Backend & DB | **۲۵ جدول نرمال‌شده PostgreSQL** (اصلاح شمارش + افزودن `user_roles`، `question_prompts`/`question_keys`، `staging_imports`، `enrollment_requests`، `user_notes`، `battle_participants`، `battle_answers`، `admin_audit_logs`، `export_audit_logs`)؛ بازه نیمه‌باز UTC (`starts_at <= now() AND now() < expires_at`)؛ باکت خصوصی Storage + Signed URL ۶۰ ثانیه‌ای؛ RPC اتمیک برای مصرف کد هش‌شده استاد و قفل نشست؛ الزام `aal2` (2FA) سمت سرور و RLS برای مدیر؛ تصحیح ۱۰۰٪ سمت سرور | ترکیب کامل نقدهای امنیتی Muse و Manus + اثبات SQL از Gemini | آماده تأیید مدیر |
| **ADR-04** | Realtime & Export | مسابقه آنلاین با **حریف سایه (ناهمزمان)** + رقابت زنده با **Supabase Broadcast & Presence** روی کانال خصوصی (`realtime.messages` RLS) و ذخیره نتیجه نهایی در Postgres؛ خروجی ماهانه استاد سمت سرور با پاک‌سازی ضد Formula Injection در CSV/Excel و فونت فارسی Embed در PDF + ثبت لاگ خروجی | پیشنهاد Muse («حریف سایه») + معماری Realtime و امنیت خروجی Manus | آماده تأیید مدیر |
| **ADR-05** | Infra & Launch | **فاز توسعه و تست:** Supabase Free + Vercel/GitHub (صرفاً تست غیرتجاری) + بکاپ رمزگذاری‌شده خارج از پروژه (`pg_dump` + `age/GPG`) با تست Restore. **فاز عرضه تجاری (فروش اشتراک):** انتقال فرانت‌اند از Vercel Hobby (غیرتجاری) به **Cloudflare Pages / Workers** یا **VPS/لیارا با Docker** + لایه واسط Storage آماده سوییچ به **Cloudflare R2** (10GB رایگان) | هشدار حقوقی/مقیاس‌پذیری Manus + معماری بدون قفل‌شدگی Gemini | آماده تأیید مدیر |

## دروازه پذیرش پیش از کد نهایی (توافق سه‌جانبه)
1. تست منفی RLS روی تمام نقش‌ها (`anon`، دانشجوی بدون اشتراک/منقضی، دانشجوی فعال، استاد خارج از درس، مدیر).
2. تست Race Condition روی دو ورود هم‌زمان (قفل نشست) و دو مصرف هم‌زمان کد دعوت استاد.
3. تست عدم وجود کلید پاسخ (`question_keys`) در پاسخ‌های شبکه پیش از تحویل آزمون/مسابقه.
