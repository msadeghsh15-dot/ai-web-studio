# قالب ورود گروهی JSON و پرامپت آماده استخراج از جزوه

این راهنما برای تبدیل جزوه، PDF یا عکس‌های کلاس به یک فایل JSON استاندارد و ورود یک‌جا در پنل محرمانه مدیر (تب «ورود گروهی JSON») ساخته شده است.

## قوانین حیاتی صحت محتوا
1. **هیچ مطلبی از خارج از منبع ساخته نمی‌شود.**
2. هر مورد باید فیلد **`source_ref`** (نام جزوه + شماره صفحه یا شماره اسلاید) داشته باشد.
3. هر بخشی که در جزوه ناخوانا، مبهم یا نیازمند تأیید استاد/مدیر باشد باید با **`"is_uncertain": true`** و توضیح در `uncertain_note` علامت بخورد.
4. تمام موارد واردشده در حالت **`draft` (پیش‌نویس)** ذخیره می‌شوند و تا زمانی که مدیر در تب «صف تأیید» روی دکمه **تأیید و انتشار** نزند، برای هیچ دانشجویی نمایش داده نمی‌شوند.

---

## ۱. نمونه کامل فایل JSON (قابل تست در پنل مدیر)

```json
{
  "version": "1.0",
  "source_document_name": "جزوه جلسه ۱ — دکتر نمونه",
  "sections": [
    {
      "section_type": "درس‌نامه",
      "title": "تعریف مفاهیم پایه فصل اول",
      "content_md": "متن دقیق و خلاصه‌شده از جزوه بدون افزودن مطلب اضافه.",
      "source_ref": "جزوه جلسه ۱، صفحه ۲، پاراگراف ۱",
      "is_uncertain": false,
      "uncertain_note": "",
      "sort_order": 1
    }
  ],
  "questions": [
    {
      "q_type": "mcq",
      "prompt": "کدام گزینه تعریف صحیح مفهوم X بر اساس جزوه است؟",
      "prompt_payload": {
        "options": [
          { "id": "a", "text": "گزینه اول" },
          { "id": "b", "text": "گزینه دوم" },
          { "id": "c", "text": "گزینه سوم" },
          { "id": "d", "text": "گزینه چهارم" }
        ]
      },
      "correct_payload": { "correct_option_id": "b" },
      "explanation": "طبق صفحه ۳ جزوه، گزینه ب دقیقاً تعریف استاد است.",
      "is_important": true,
      "source_ref": "جزوه جلسه ۱، صفحه ۳",
      "is_uncertain": false,
      "uncertain_note": ""
    },
    {
      "q_type": "true_false",
      "prompt": "عبارت Y همیشه در شرایط استاندارد برقرار است.",
      "prompt_payload": {},
      "correct_payload": { "answer": false },
      "explanation": "در صفحه ۴ جزوه استثنای این قانون ذکر شده است.",
      "is_important": false,
      "source_ref": "جزوه جلسه ۱، صفحه ۴",
      "is_uncertain": false,
      "uncertain_note": ""
    },
    {
      "q_type": "fill_blank",
      "prompt": "واحد اندازه‌گیری کمیت Z برابر با ___ است.",
      "prompt_payload": { "blanks_count": 1 },
      "correct_payload": { "accepted_answers": [["ژول", "J"]] },
      "explanation": "جدول صفحه ۵ جزوه.",
      "is_important": false,
      "source_ref": "جزوه جلسه ۱، صفحه ۵",
      "is_uncertain": true,
      "uncertain_note": "دست‌خط کنار جدول کمی ناخوانا بود؛ لطفاً بررسی شود."
    }
  ],
  "flashcards": [
    {
      "front_text": "فرمول اصلی قانون اول",
      "back_text": "پاسخ دقیق مطابق صفحه ۲ جزوه",
      "is_bidirectional": true,
      "source_ref": "جزوه جلسه ۱، صفحه ۲",
      "is_uncertain": false
    }
  ],
  "exam_night_items": [
    {
      "kind": "common_mistake",
      "content_md": "دانشجویان اغلب واحد A را با واحد B اشتباه می‌گیرند.",
      "source_ref": "جزوه جلسه ۱، حاشیه صفحه ۵",
      "is_uncertain": false
    }
  ]
}
```

---

## ۲. پرامپت آماده برای ساخت فایل JSON از جزوه و عکس

متن زیر را کپی کن و همراه با فایل PDF یا عکس جزوه به هوش مصنوعی بده:

```text
تو استخراج‌کننده دقیق محتوای آموزشی هستی. فقط و فقط از روی جزوه/PDF/عکس پیوست‌شده، یک فایل JSON معتبر دقیقاً مطابق ساختار زیر بساز.

قوانین سخت‌گیرانه:
1. هیچ اطلاعاتی از دانش عمومی خودت اضافه نکن. اگر مطلبی در جزوه نیست، آن را ننویس.
2. برای هر بخش، سؤال، فلش‌کارت و نکته شب امتحان، فیلد source_ref را با ذکر دقیق شماره صفحه/اسلاید جزوه پر کن.
3. اگر جمله‌ای در عکس ناخوانا بود یا در پاسخ مطمئن نبودی، حدس نزن؛ مقدار "is_uncertain": true بگذار و علت شک را در "uncertain_note" بنویس.
4. انواع سؤال مجاز در q_type فقط این‌ها هستند:
   mcq, descriptive, image, true_false, fill_blank, matching, ordering, image_hotspot
5. انواع مجاز در exam_night_items.kind فقط این‌ها هستند:
   summary, key_point, important_q, common_mistake
6. خروجی را فقط به صورت یک بلوک JSON خالص بدون توضیح اضافه تحویل بده و کلیدهای بالا (version, source_document_name, sections, questions, flashcards, exam_night_items) را دقیقاً رعایت کن.
```
