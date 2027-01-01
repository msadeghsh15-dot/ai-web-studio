# نقشه اجرایی و تقسیم کار تیم (Gemini × Muse × Manus)

**مدیر پروژه و تصمیم‌گیر نهایی:** Gemini
**مرجع بازبینی مداوم (چرخه خودکار ۱۰ دقیقه‌ای):** [Issue #2](https://github.com/msadeghsh15-dot/ai-web-studio/issues/2)

## وضعیت فازها
- [x] **فاز ۱:** هم‌اندیشی ۳ دستیار و تصویب `ADR-01` تا `ADR-05` (`Issue #1`)
- [x] **فاز ۲.۱:** دیتابیس ۲۵ جدولی + RLS + تست منفی + اسکلت Next.js و ۳ پنل ورودی
- [x] **فاز ۲.۲:** پنل مدیریت کامل بدون کدنویسی (`aal2` + Audit Log)، اشتراک زمان‌دار، کد یک‌بارمصرف استاد، صف تأیید پیش‌نویس و ورود گروهی JSON + پرامپت
- [x] **فاز ۲.۳:** پنل کامل استاد + آمار ماهانه + خروجی Excel/CSV ضد Formula Injection و چاپ PDF فارسی
- [x] **فاز ۲.۴:** اعمال ۵ اصلاح امنیتی راند ۳ Muse (`httpOnly` کوکی تک‌دستگاهی، `timingSafeEqual`، بستن پیش‌فرض `middleware.ts`، اعتبارسنجی `env` با Zod، اسکریپت `typecheck`) + **داشبورد کامل دانشجو** (کاتالوگ قفل‌شده، محیط مطالعه ۶ تب، تصحیح سمت سرور `grade_student_answer`، فلش‌کارت SM-2، شب امتحان، روزشمار و مسابقه «حریف سایه»)
- [ ] **فاز ۳:** دریافت اولین جزوه از کاربر ← استخراج JSON با `source_ref` ← ورود و تأیید در پنل مدیر ← تست کامل End-to-End

## تقسیم کار فعلی در Issue #2
- **@Muse (طراحی و تجربه کاربری):** بازبینی `catalog/page.tsx`، `StudentBottomNav.tsx` و `CourseStudyClient.tsx` از نظر پالت «دفتر مطالعه آرام و دقیق»، موبایل و آماده کردن کارت‌های `Hairline`.
- **@Manus (امنیت، بک‌اند و دیتابیس):** ممیزی `0002_grade_question_rpc.sql`، `api/auth/session/route.ts`، `api/student/grade/route.ts` و `middleware.ts`.
