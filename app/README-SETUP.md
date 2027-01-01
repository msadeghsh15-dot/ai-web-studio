# راهنمای ساده راه‌اندازی و تست فاز ۲ (مخصوص مبتدی)

## قدم ۱: ساخت پروژه رایگان Supabase و اجرای دیتابیس
1. وارد [supabase.com](https://supabase.com) شوید و یک پروژه جدید (Free) بسازید.
2. از منوی سمت چپ وارد **SQL Editor** شوید، محتوای فایل `supabase/migrations/0001_initial_schema.sql` را کپی و **Run** کنید.
3. برای اطمینان از امنیت، محتوای `supabase/tests/rls_security_tests.sql` را در SQL Editor اجرا کنید؛ باید هر ۳ پیام `PASS` را ببینید.

## قدم ۲: تنظیم کلیدها و اجرای سایت روی کامپیوتر
1. داخل پوشه `app/` فایل `.env.example` را کپی کرده و اسمش را `.env.local` بگذارید.
2. مقادیر `NEXT_PUBLIC_SUPABASE_URL` و `NEXT_PUBLIC_SUPABASE_ANON_KEY` را از تنظیمات API در Supabase داخل آن بگذارید و برای `ADMIN_PORTAL_SLUG` یک عبارت مخفی طولانی (مثلاً `modir-98k4m2p7`) انتخاب کنید.
3. در ترمینال داخل پوشه `app/` اجرا کنید:
   ```bash
   npm install
   npm run dev
   ```
4. مرورگر را روی `http://localhost:3000` باز کنید و این ۴ صفحه را تست کنید:
   - صفحه اصلی و پیش‌نمایش قفل‌دار: `/`
   - ثبت‌نام و ورود دانشجو: `/auth/register` و `/auth/login`
   - ثبت‌نام استاد با کد تأیید: `/professor/register`
   - پنل مخفی مدیر: `/portal/مقدار-ADMIN_PORTAL_SLUG` (اگر آدرس اشتباه بزنید باید `404` ببینید).
