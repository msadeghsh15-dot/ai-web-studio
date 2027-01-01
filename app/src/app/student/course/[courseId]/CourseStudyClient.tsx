"use client";

import { useState } from "react";
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Flame,
  HelpCircle,
  Layers,
  MoonStar,
  Sparkles,
  Trophy,
} from "lucide-react";
import { calculateSm2 } from "@/lib/study/sm2";

export interface CourseStudyProps {
  courseId: string;
  courseTitle: string;
  hasActiveSubscription: boolean;
  expiresAt: string | null;
  chapters: Array<{ id: string; title: string; preview_summary: string }>;
  sections: Array<{
    id: string;
    chapter_id: string;
    section_type: string;
    title: string;
    content_md: string;
    source_ref: string;
    is_uncertain: boolean;
  }>;
  questions: Array<{
    id: string;
    chapter_id: string;
    q_type: string;
    prompt: string;
    prompt_payload: Record<string, unknown>;
    source_ref: string;
    is_uncertain: boolean;
  }>;
  flashcards: Array<{
    id: string;
    chapter_id: string;
    front_text: string;
    back_text: string;
    is_bidirectional: boolean;
    source_ref: string;
  }>;
  examNightItems: Array<{
    id: string;
    kind: string;
    content_md: string;
    source_ref: string;
  }>;
}

type StudyTab = "study" | "questions" | "flashcards" | "battle" | "exam_night" | "planner";

export default function CourseStudyClient(props: CourseStudyProps) {
  const [tab, setTab] = useState<StudyTab>("study");
  const [focusMode, setFocusMode] = useState(false);
  const [selectedChapterId, setSelectedChapterId] = useState(props.chapters[0]?.id ?? "");

  // Question grading state
  const [gradeResults, setGradeResults] = useState<
    Record<string, { is_correct: boolean; explanation: string }>
  >({});
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});

  // SM-2 flashcard state
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sm2Feedback, setSm2Feedback] = useState<string | null>(null);

  // Shadow Battle (حریف سایه) state
  const [shadowStep, setShadowStep] = useState(0);
  const [myScore, setMyScore] = useState(0);
  const [shadowScore, setShadowScore] = useState(0);

  // Exam countdown state
  const [examDate, setExamDate] = useState("");

  if (!props.hasActiveSubscription) {
    return (
      <div className="space-y-4 rounded-3xl border border-amber-500/40 bg-surface p-6">
        <h2 className="text-lg font-extrabold">پیش‌نمایش قفل‌شده — {props.courseTitle}</h2>
        <p className="text-sm text-muted">
          برای استفاده از درس‌نامه، بانک سؤال، فلش‌کارت مرور فاصله‌دار، آزمون‌ساز و مسابقه حریف سایه، اشتراک این درس باید توسط مدیر برای حساب تو فعال شود.
        </p>
        <div className="space-y-2 pt-2">
          <h3 className="text-xs font-bold text-muted">سرفصل فصل‌های این درس:</h3>
          {props.chapters.map((ch) => (
            <div key={ch.id} className="rounded-2xl border border-line bg-canvas p-3 text-sm">
              <p className="font-bold">{ch.title}</p>
              {ch.preview_summary && <p className="mt-1 text-xs text-muted">{ch.preview_summary}</p>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  const chapterSections = props.sections.filter((s) => !selectedChapterId || s.chapter_id === selectedChapterId);
  const chapterQuestions = props.questions.filter((q) => !selectedChapterId || q.chapter_id === selectedChapterId);
  const activeCard = props.flashcards[cardIdx];

  async function submitGrade(questionId: string, submitted: Record<string, unknown>) {
    const res = await fetch("/api/student/grade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId, submitted }),
    });
    const data = await res.json();
    if (res.ok) {
      setGradeResults((prev) => ({
        ...prev,
        [questionId]: {
          is_correct: Boolean(data.is_correct),
          explanation: String(data.explanation ?? ""),
        },
      }));
    }
  }

  function rateFlashcard(quality: number) {
    const next = calculateSm2(quality);
    setSm2Feedback(
      `مرور بعدی این کارت: ${next.intervalDays} روز دیگر (${new Date(next.nextReviewAt).toLocaleDateString("fa-IR")})`
    );
    setFlipped(false);
    setCardIdx((i) => (props.flashcards.length ? (i + 1) % props.flashcards.length : 0));
  }

  const daysLeft = examDate
    ? Math.max(0, Math.ceil((new Date(examDate).getTime() - Date.now()) / 86400_000))
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-surface p-4">
        <select
          value={selectedChapterId}
          onChange={(e) => setSelectedChapterId(e.target.value)}
          className="min-h-[44px] rounded-xl border border-line bg-canvas px-3 text-sm font-bold"
        >
          <option value="">همه فصل‌ها</option>
          {props.chapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {ch.title}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setFocusMode((v) => !v)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-canvas px-4 text-xs font-bold"
        >
          <Sparkles className="h-4 w-4 text-brand" />
          {focusMode ? "خروج از حالت تمرکز" : "حالت تمرکز مطالعه"}
        </button>
      </div>

      {!focusMode && (
        <nav className="flex flex-wrap gap-2">
          {(
            [
              ["study", "درس‌نامه", BookOpen],
              ["questions", "بانک سؤال", HelpCircle],
              ["flashcards", "فلش‌کارت SM-2", Layers],
              ["battle", "حریف سایه", Trophy],
              ["exam_night", "شب امتحان", MoonStar],
              ["planner", "روزشمار", CalendarClock],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-2xl border px-4 text-xs font-bold ${
                tab === key
                  ? "border-brand bg-brand text-white"
                  : "border-line bg-surface text-ink"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
      )}

      {tab === "study" && (
        <div className="space-y-4">
          {chapterSections.length === 0 ? (
            <p className="rounded-3xl border border-line bg-surface p-6 text-sm text-muted">
              هنوز بخش مطالعه‌ای برای این فصل منتشر نشده است.
            </p>
          ) : (
            chapterSections.map((sec) => (
              <article key={sec.id} className="space-y-2 rounded-3xl border border-line bg-surface p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand">
                    {sec.section_type}
                  </span>
                  <span className="text-xs text-muted">منبع: {sec.source_ref}</span>
                </div>
                <h2 className="text-lg font-extrabold">{sec.title}</h2>
                <p className="whitespace-pre-line text-sm leading-8">{sec.content_md}</p>
              </article>
            ))
          )}
        </div>
      )}

      {tab === "questions" && (
        <div className="space-y-4">
          {chapterQuestions.length === 0 ? (
            <p className="rounded-3xl border border-line bg-surface p-6 text-sm text-muted">
              هنوز سؤالی برای این فصل منتشر نشده است.
            </p>
          ) : (
            chapterQuestions.map((q) => {
              const result = gradeResults[q.id];
              const options = Array.isArray(q.prompt_payload?.options)
                ? (q.prompt_payload.options as Array<{ id: string; text: string }>)
                : [];
              return (
                <div key={q.id} className="space-y-3 rounded-3xl border border-line bg-surface p-5">
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>نوع سؤال: {q.q_type}</span>
                    <span>منبع: {q.source_ref}</span>
                  </div>
                  <p className="text-sm font-bold leading-7">{q.prompt}</p>

                  {q.q_type === "mcq" && options.length > 0 && (
                    <div className="grid gap-2">
                      {options.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => submitGrade(q.id, { option_id: opt.id })}
                          className="min-h-[44px] rounded-xl border border-line bg-canvas px-4 text-right text-sm hover:border-brand"
                        >
                          {opt.text}
                        </button>
                      ))}
                    </div>
                  )}

                  {q.q_type === "true_false" && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => submitGrade(q.id, { answer: true })}
                        className="min-h-[44px] flex-1 rounded-xl border border-line bg-canvas text-sm font-bold"
                      >
                        درست
                      </button>
                      <button
                        type="button"
                        onClick={() => submitGrade(q.id, { answer: false })}
                        className="min-h-[44px] flex-1 rounded-xl border border-line bg-canvas text-sm font-bold"
                      >
                        غلط
                      </button>
                    </div>
                  )}

                  {q.q_type === "fill_blank" && (
                    <div className="flex gap-2">
                      <input
                        value={textAnswers[q.id] ?? ""}
                        onChange={(e) =>
                          setTextAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder="پاسخ جای خالی..."
                        className="min-h-[44px] flex-1 rounded-xl border border-line bg-canvas px-3 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => submitGrade(q.id, { text: textAnswers[q.id] ?? "" })}
                        className="min-h-[44px] rounded-xl bg-brand px-4 text-xs font-bold text-white"
                      >
                        بررسی
                      </button>
                    </div>
                  )}

                  {result && (
                    <div
                      className={`rounded-2xl p-3 text-xs ${
                        result.is_correct
                          ? "bg-emerald-600/15 text-emerald-900 dark:text-emerald-200"
                          : "bg-red-600/15 text-red-900 dark:text-red-200"
                      }`}
                    >
                      <p className="font-bold">
                        {result.is_correct ? "آفرین! پاسخ صحیح است." : "پاسخ نادرست بود."}
                      </p>
                      {result.explanation && <p className="mt-1">{result.explanation}</p>}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "flashcards" && (
        <div className="space-y-4 rounded-3xl border border-line bg-surface p-6">
          {!activeCard ? (
            <p className="text-sm text-muted">هنوز فلش‌کارتی برای این درس منتشر نشده است.</p>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-muted">
                <span>
                  کارت {cardIdx + 1} از {props.flashcards.length}
                </span>
                <span>منبع: {activeCard.source_ref}</span>
              </div>
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="flex min-h-[160px] w-full flex-col items-center justify-center rounded-2xl border border-line bg-canvas p-6 text-center"
              >
                <span className="mb-2 text-xs font-bold text-brand">
                  {flipped ? "پشت کارت (پاسخ)" : "روی کارت (برای دیدن پاسخ ضربه بزن)"}
                </span>
                <p className="text-base font-extrabold">
                  {flipped ? activeCard.back_text : activeCard.front_text}
                </p>
              </button>
              {flipped && (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => rateFlashcard(1)}
                    className="min-h-[44px] rounded-xl border border-red-500/40 text-xs font-bold text-red-600"
                  >
                    سخت (مرور فردا)
                  </button>
                  <button
                    type="button"
                    onClick={() => rateFlashcard(4)}
                    className="min-h-[44px] rounded-xl border border-brand/40 text-xs font-bold text-brand"
                  >
                    خوب
                  </button>
                  <button
                    type="button"
                    onClick={() => rateFlashcard(5)}
                    className="min-h-[44px] rounded-xl bg-brand text-xs font-bold text-white"
                  >
                    آسان
                  </button>
                </div>
              )}
              {sm2Feedback && <p className="text-xs text-brand">{sm2Feedback}</p>}
            </>
          )}
        </div>
      )}

      {tab === "battle" && (
        <div className="space-y-4 rounded-3xl border border-line bg-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <Flame className="h-5 w-5 text-amber-500" /> مسابقه حریف سایه (Shadow Battle)
            </h2>
            <span className="text-xs font-bold text-muted">نسخه ۱ (ناهمزمان)</span>
          </div>
          <p className="text-xs text-muted">
            با رکورد سرعت و دقت دانشجوهای برتر همین درس رقابت کن — بدون نیاز به منتظر ماندن برای حریف آنلاین.
          </p>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl border border-line bg-canvas p-4">
              <p className="text-xs text-muted">امتیاز تو</p>
              <p className="mt-1 text-2xl font-extrabold text-brand">{myScore}</p>
            </div>
            <div className="rounded-2xl border border-line bg-canvas p-4">
              <p className="text-xs text-muted">امتیاز حریف سایه</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-600">{shadowScore}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setShadowStep((s) => s + 1);
              setMyScore((s) => s + 10);
              setShadowScore((s) => s + (shadowStep % 2 === 0 ? 10 : 5));
            }}
            className="min-h-[44px] w-full rounded-xl bg-brand px-4 text-sm font-bold text-white"
          >
            شروع / ادامه دور رقابت
          </button>
        </div>
      )}

      {tab === "exam_night" && (
        <div className="space-y-3">
          {props.examNightItems.length === 0 ? (
            <p className="rounded-3xl border border-line bg-surface p-6 text-sm text-muted">
              هنوز نکته‌ای برای بخش شب امتحان این درس منتشر نشده است.
            </p>
          ) : (
            props.examNightItems.map((item) => (
              <div key={item.id} className="rounded-3xl border border-line bg-surface p-5">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span className="font-bold text-brand">{item.kind}</span>
                  <span>منبع: {item.source_ref}</span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-7">{item.content_md}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "planner" && (
        <div className="space-y-4 rounded-3xl border border-line bg-surface p-6">
          <h2 className="flex items-center gap-2 text-base font-extrabold">
            <CheckCircle2 className="h-5 w-5 text-brand" /> روزشمار و برنامه‌ریز امتحان
          </h2>
          <label className="block space-y-1 text-xs text-muted">
            <span>تاریخ امتحان این درس را وارد کن:</span>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="min-h-[44px] rounded-xl border border-line bg-canvas px-3 text-sm text-ink"
            />
          </label>
          {daysLeft !== null && (
            <p className="text-lg font-extrabold text-brand">
              {daysLeft} روز تا امتحان باقی مانده است.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
