# [GEMINI] — راند 1 — نقشه کامل سایت، دیتابیس، امنیت و قالب JSON

> اسکیل‌های رعایت‌شده: `spec-driven-development`, `supabase`, `supabase-postgres-best-practices`, `security-best-practices`, `ui-ux-pro-max`, `vercel-react-best-practices`, `mcq-exam-designer`, `exam-ready`

## ۱. نقشه سایت (Sitemap)

### بخش کاربران و دانشجویان
- `/` — صفحه اصلی (داشبورد دانشجو: مرورهای امروز، روزشمار امتحان‌های نزدیک، ادامه مطالعه، میانبر آزمون غلط‌ها)
- `/auth/login` و `/auth/register` — ورود و ثبت‌نام امن (ایمیل + رمز عبور + بازیابی رمز)
- `/courses` — فهرست همه درس‌های منتشرشده
- `/courses/[courseSlug]` — صفحه یک درس (فصل‌ها، درصد پیشرفت، میانبر آزمون جامع و شب امتحان همان درس)
- `/courses/[courseSlug]/[chapterSlug]` — صفحه یک فصل (بخش‌های مطالعه متناسب با جنس همان درس + نمایش دقیق محل هر مطلب در منبع + لینک تمرین و فلش‌کارت فصل)
- `/flashcards` — مرور فلش‌کارت‌های امروز با الگوریتم مرور فاصله‌دار (دکمه‌های: سخت / متوسط / آسان)
- `/exams` — آزمون‌ساز (انتخاب فصلی، جامع، زمان‌دار یا مرور غلط‌ها) + صفحه اجرای آزمون و کارنامه تحلیلی
- `/exam-night/[courseSlug]` — حالت شب امتحان (خلاصه، نکات کلیدی، سؤال‌های مهم، اشتباهات رایج)
- `/planner` — یادآورها، برنامه مرور و روزشمار امتحان‌ها
- `/progress` — گزارش پیشرفت و نمودار نقاط ضعف به تفکیک درس و فصل

### پنل مدیریت بدون کدنویسی (فقط برای نقش `admin`)
- `/admin` — داشبورد ادمین (تعداد پیش‌نویس‌های منتظر تأیید، موارد نامطمئن، آمار کاربران)
- `/admin/courses` — ساخت و ویرایش درس، فصل و بخش‌های اختصاصی هر درس (بدون کدنویسی)
- `/admin/content` — مدیریت بانک سؤال ۶ نوعی، فلش‌کارت‌ها و نکات شب امتحان
- `/admin/review` — **صف تأیید انتشار:** نمایش محتواهای `draft` و موارد علامت‌خورده `is_uncertain`؛ هیچ محتوایی قبل از کلیک روی «تأیید و انتشار» به دانشجو نمایش داده نمی‌شود
- `/admin/import` — **ورود گروهی با فایل JSON** (با پیش‌نمایش، بررسی خطا و ورود مستقیم به‌صورت `draft`)
- `/admin/backup` — دانلود فایل پشتیبان کامل کل داده‌ها (JSON) و بازگردانی امن

---

## ۲. ساختار دیتابیس (PostgreSQL روی Supabase)

| جدول | نقش ساده | ستون‌های کلیدی |
|---|---|---|
| `profiles` | اطلاعات کاربران و نقش آن‌ها | `id (uuid = auth.users.id)`, `full_name`, `role ('student'|'admin')`, `created_at` |
| `courses` | لیست درس‌ها | `id`, `slug`, `title`, `description`, `section_types (jsonb)`, `status ('draft'|'published')`, `sort_order` |
| `chapters` | فصل‌های هر درس | `id`, `course_id`, `slug`, `title`, `sort_order`, `status` |
| `study_sections` | بخش‌های مطالعه هر فصل (متناسب با درس) | `id`, `chapter_id`, `section_type`, `title`, `content_md`, `image_url`, `source_ref`, `is_uncertain`, `uncertain_note`, `status` |
| `questions` | بانک سؤال ۶ نوعی | `id`, `course_id`, `chapter_id`, `q_type ('mcq'|'descriptive'|'image'|'true_false'|'fill_blank'|'matching')`, `prompt`, `image_url`, `payload (jsonb)`, `explanation`, `is_important`, `source_ref`, `is_uncertain`, `status` |
| `flashcards` | فلش‌کارت‌های متنی/تصویری/دوطرفه | `id`, `course_id`, `chapter_id`, `front_text`, `front_image`, `back_text`, `back_image`, `is_bidirectional`, `source_ref`, `is_uncertain`, `status` |
| `flashcard_reviews` | وضعیت مرور فاصله‌دار هر کاربر (SM-2) | `id`, `user_id`, `flashcard_id`, `ease_factor`, `interval_days`, `repetitions`, `next_review_at` |
| `exam_attempts` | تاریخچه آزمون‌های هر کاربر | `id`, `user_id`, `course_id`, `mode ('chapter'|'full'|'timed'|'mistakes')`, `score_percent`, `started_at`, `finished_at` |
| `exam_answers` | پاسخ هر سؤال در آزمون (برای نقاط ضعف و مرور غلط‌ها) | `id`, `attempt_id`, `user_id`, `question_id`, `user_answer (jsonb)`, `is_correct` |
| `exam_night_items` | محتوای شب امتحان هر درس/فصل | `id`, `course_id`, `chapter_id`, `kind ('summary'|'key_point'|'important_q'|'common_mistake')`, `content_md`, `source_ref`, `is_uncertain`, `status` |
| `reminders` | برنامه مرور و روزشمار امتحان هر کاربر | `id`, `user_id`, `course_id`, `title`, `due_at`, `kind ('exam_countdown'|'review')`, `is_done` |
| `import_logs` | سابقه ورودهای گروهی JSON | `id`, `admin_id`, `filename`, `items_count`, `created_at` |

### قوانین امنیتی (Supabase RLS)
1. روی **تمام ۱۲ جدول** RLS فعال است.
2. نقش ادمین در `profiles.role` (محافظت‌شده در برابر تغییر توسط خود کاربر) + `app_metadata` نگهداری می‌شود و هرگز از `user_metadata` استفاده نمی‌شود.
3. دانشجویان فقط ردیف‌های `status = 'published'` را می‌بینند؛ هیچ پیش‌نویس یا محتوای تأییدنشده‌ای هرگز لو نمی‌رود.
4. داده‌های شخصی (`flashcard_reviews`, `exam_attempts`, `exam_answers`, `reminders`) فقط با `(select auth.uid()) = user_id` قابل خواندن و ویرایش هستند.

---

## ۳. قالب استاندارد فایل JSON برای ورود گروهی

```json
{
  "schema_version": "1.0",
  "course": {
    "slug": "sample-course",
    "title": "نام درس",
    "section_types": ["درس‌نامه", "نکات کلیدی", "مثال حل‌شده"]
  },
  "chapter": {
    "slug": "chapter-01",
    "title": "فصل اول: عنوان فصل",
    "sort_order": 1
  },
  "study_sections": [
    {
      "section_type": "درس‌نامه",
      "title": "عنوان بخش",
      "content_md": "متن دقیق برگرفته از جزوه...",
      "source_ref": "جزوه جلسه ۱، صفحه ۳، پاراگراف ۲",
      "is_uncertain": false,
      "uncertain_note": ""
    }
  ],
  "questions": [
    {
      "q_type": "mcq",
      "prompt": "صورت سؤال...",
      "payload": {
        "options": ["گزینه ۱", "گزینه ۲", "گزینه ۳", "گزینه ۴"],
        "correct_index": 0
      },
      "explanation": "توضیح پاسخ صحیح از متن جزوه...",
      "is_important": true,
      "source_ref": "جزوه جلسه ۱، صفحه ۴",
      "is_uncertain": false
    }
  ],
  "flashcards": [
    {
      "front_text": "سؤال یا اصطلاح روی کارت",
      "back_text": "پاسخ کوتاه و دقیق از جزوه",
      "is_bidirectional": true,
      "source_ref": "جزوه جلسه ۱، صفحه ۵",
      "is_uncertain": false
    }
  ],
  "exam_night_items": [
    {
      "kind": "common_mistake",
      "content_md": "توضیح اشتباه رایج در امتحان...",
      "source_ref": "جزوه جلسه ۱، صفحه ۶",
      "is_uncertain": false
    }
  ]
}
```

---

## ۴. نقد و چالش فنی برای Muse و Manus در راند ۱
1. **چالش UI/UX برای Muse:** چطور فرم ساخت ۶ نوع سؤال (`mcq`, `descriptive`, `image`, `true_false`, `fill_blank`, `matching`) و رابط سؤال وصل‌کردنی (`matching`) را روی صفحه موبایل ۳۹۰ پیکسلی فارسی طراحی کنیم که ساده، بدون اسکرول افقی و برای مبتدی کاملاً قابل‌فهم باشد؟
2. **چالش معماری/امنیت برای Manus:** برای جلوگیری از تقلب یا لو رفتن پاسخ صحیح در آزمون‌های زمان‌دار، آیا جدول `questions` را به دو بخش عمومی (صورت سؤال) و خصوصی (پاسخ صحیح) جدا کنیم یا از یک Postgres View / RPC امن استفاده کنیم؟ همچنین بهترین راه جلوگیری از خواب رفتن پروژه رایگان Supabase و پشتیبان‌گیری خودکار چیست؟
