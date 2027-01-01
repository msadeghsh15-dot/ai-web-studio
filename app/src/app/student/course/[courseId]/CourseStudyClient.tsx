"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  Lock,
  MoonStar,
  Swords,
} from "lucide-react";
import MarkdownView from "@/components/MarkdownView";

type Chapter = { id: string; title: string; preview_summary: string | null };
type Section = {
  id: string;
  chapter_id: string;
  section_type: string;
  title: string;
  content_md: string;
  source_ref: string;
  is_uncertain: boolean;
};
type Question = {
  id: string;
  chapter_id: string;
  q_type: string;
  prompt: string;
  prompt_payload: Record<string, unknown>;
  source_ref: string;
  is_uncertain: boolean;
};
type Flashcard = {
  id: string;
  chapter_id: string;
  front_text: string;
  back_text: string;
  is_bidirectional: boolean;
  source_ref: string;
};
type FlashcardReviewRow = {
  flashcard_id: string;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_at: string;
};
type ExamNightItem = {
  id: string;
  kind: string;
  content_md: string;
  source_ref: string;
};

type TabKey = "study" | "questions" | "flashcards" | "shadow" | "exam_night" | "planner";

const Q_TYPE_LABELS: Record<string, string> = {
  mcq: "چهارگزینه‌ای",
  true_false: "درست / غلط",
  fill_blank: "جای خالی",
  descriptive: "تشریحی",
  image: "تصویری",
  matching: "وصل‌کردنی",
  ordering: "ترتیب‌چینی",
  image_hotspot: "نقطه‌گذاری روی تصویر",
};

const EXAM_NIGHT_LABELS: Record<string, string> = {
  summary: "خلاصه سریع",
  key_point: "نکته طلایی",
  important_q: "سؤال مهم امتحانی",
  common_mistake: "اشتباه رایج",
};

export interface CourseStudyProps {
  courseId: string;
  courseTitle: string;
  hasActiveSubscription: boolean;
  expiresAt: string | null;
  chapters: Chapter[];
  sections: Section[];
  questions: Question[];
  flashcards: Flashcard[];
  flashcardReviews: FlashcardReviewRow[];
  examNightItems: ExamNightItem[];
  shadowBenchmark: {
    attempt_count: number;
    avg_score_percent: number;
    top_score_percent: number;
  };
}

export default function CourseStudyClient({
  courseId,
  courseTitle,
  hasActiveSubscription,
  chapters,
  sections,
  questions,
  flashcards,
  flashcardReviews,
  examNightItems,
  shadowBenchmark,
}: CourseStudyProps) {
  const searchParams = useSearchParams();
  const queryTab = searchParams.get("tab") as TabKey | null;
  const validTabs: TabKey[] = ["study", "questions", "flashcards", "shadow", "exam_night", "planner"];

  const [tab, setTab] = useState<TabKey>(
    queryTab && validTabs.includes(queryTab) ? queryTab : "study"
  );
  const [focusMode, setFocusMode] = useState(false);
  const [selectedChapter, setSelectedChapter] = useState<string>(chapters[0]?.id ?? "");

  useEffect(() => {
    if (queryTab && validTabs.includes(queryTab)) {
      setTab(queryTab);
    }
  }, [queryTab]);

  // Question grading state (server-side, anti-leak, with loading & error handling)
  const [gradeResult, setGradeResult] = useState<
    Record<
      string,
      {
        is_correct: boolean;
        needs_self_review?: boolean;
        explanation?: string;
        remaining_attempts?: number;
        error?: string;
      }
    >
  >({});
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});

  // Real SM-2 Flashcard state synced with DB
  const [reviewMap, setReviewMap] = useState<Record<string, FlashcardReviewRow>>(() => {
    const map: Record<string, FlashcardReviewRow> = {};
    for (const r of flashcardReviews) {
      map[r.flashcard_id] = r;
    }
    return map;
  });
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [cardSaving, setCardSaving] = useState(false);
  const [cardNotice, setCardNotice] = useState<string | null>(null);

  // Real question-based Shadow Battle state (zero fake +10 buttons!)
  const autoGradableQuestions = useMemo(
    () => questions.filter((q) => ["mcq", "true_false", "fill_blank"].includes(q.q_type)),
    [questions]
  );
  const [shadowIdx, setShadowIdx] = useState(0);
  const [shadowCorrect, setShadowCorrect] = useState(0);
  const [shadowAnswered, setShadowAnswered] = useState(0);
  const [shadowBusy, setShadowBusy] = useState(false);
  const [shadowError, setShadowError] = useState<string | null>(null);

  // Exam countdown persisted in localStorage per course
  const storageKey = `darsyar_exam_date_${courseId}`;
  const [examDate, setExamDate] = useState("");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) setExamDate(saved);
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  function handleExamDateChange(val: string) {
    setExamDate(val);
    try {
      if (val) window.localStorage.setItem(storageKey, val);
      else window.localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  }

  const chapterSections = sections.filter(
    (s) => !selectedChapter || s.chapter_id === selectedChapter
  );
  const chapterQuestions = questions.filter(
    (q) => !selectedChapter || q.chapter_id === selectedChapter
  );

  // Sort due flashcards first based on real next_review_at
  const sortedFlashcards = useMemo(() => {
    const nowMs = Date.now();
    return [...flashcards].sort((a, b) => {
      const ra = reviewMap[a.id];
      const rb = reviewMap[b.id];
      const dueA = ra ? new Date(ra.next_review_at).getTime() : 0;
      const dueB = rb ? new Date(rb.next_review_at).getTime() : 0;
      const aIsDue = dueA <= nowMs ? 0 : 1;
      const bIsDue = dueB <= nowMs ? 0 : 1;
      if (aIsDue !== bIsDue) return aIsDue - bIsDue;
      return dueA - dueB;
    });
  }, [flashcards, reviewMap]);

  const dueCount = useMemo(() => {
    const nowMs = Date.now();
    return sortedFlashcards.filter((c) => {
      const r = reviewMap[c.id];
      return !r || new Date(r.next_review_at).getTime() <= nowMs;
    }).length;
  }, [sortedFlashcards, reviewMap]);

  async function submitGrade(questionId: string, submitted: Record<string, unknown>) {
    setGradingId(questionId);
    try {
      const res = await fetch("/api/student/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, submitted }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGradeResult((prev) => ({
          ...prev,
          [questionId]: {
            is_correct: false,
            error: data.error ?? "خطا در تصحیح پاسخ. دوباره تلاش کنید.",
          },
        }));
      } else {
        setGradeResult((prev) => ({
          ...prev,
          [questionId]: {
            is_correct: Boolean(data.is_correct),
            needs_self_review: Boolean(data.needs_self_review),
            explanation: data.explanation ?? "",
            remaining_attempts:
              typeof data.remaining_attempts === "number" ? data.remaining_attempts : undefined,
          },
        }));
      }
    } catch {
      setGradeResult((prev) => ({
        ...prev,
        [questionId]: {
          is_correct: false,
          error: "ارتباط با سرور برقرار نشد. اینترنت خود را بررسی کنید.",
        },
      }));
    } finally {
      setGradingId(null);
    }
  }

  async function rateFlashcard(quality: 1 | 3 | 4 | 5) {
    const current = sortedFlashcards[cardIdx];
    if (!current || cardSaving) return;
    setCardSaving(true);
    setCardNotice(null);
    try {
      const res = await fetch("/api/student/flashcards/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flashcardId: current.id, quality }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setCardNotice(data.error ?? "خطا در ذخیره مرور فلش‌کارت.");
      } else {
        setReviewMap((prev) => ({
          ...prev,
          [current.id]: {
            flashcard_id: current.id,
            ease_factor: data.easeFactor,
            interval_days: data.intervalDays,
            repetitions: data.repetitions,
            next_review_at: data.nextReviewAt,
          },
        }));
        setCardNotice(
          `در دیتابیس ثبت شد — مرور بعدی: ${data.intervalDays} روز دیگر (تکرار ${data.repetitions}).`
        );
        setFlipped(false);
        setCardIdx((idx) => (idx + 1) % Math.max(1, sortedFlashcards.length));
      }
    } catch {
      setCardNotice("خطا در ارتباط با سرور برای ذخیره مرور فلش‌کارت.");
    } finally {
      setCardSaving(false);
    }
  }

  async function submitShadowAnswer(question: Question, submitted: Record<string, unknown>) {
    if (shadowBusy) return;
    setShadowBusy(true);
    setShadowError(null);
    try {
      const res = await fetch("/api/student/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: question.id, submitted }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setShadowError(data.error ?? "خطا در ثبت پاسخ.");
      } else {
        if (data.is_correct) setShadowCorrect((c) => c + 1);
        setShadowAnswered((a) => a + 1);
        setShadowIdx((i) => i + 1);
      }
    } catch {
      setShadowError("ارتباط با سرور برقرار نشد.");
    } finally {
      setShadowBusy(false);
    }
  }

  if (!hasActiveSubscription) {
    return (
      <section className="space-y-4 rounded-3xl border border-line bg-surface p-6">
        <div className="flex items-center gap-2 text-amber">
          <Lock className="h-5 w-5" aria-hidden="true" />
          <h2 className="text-lg font-extrabold">پیش‌نمایش قفل‌شده — {courseTitle}</h2>
        </div>
        <p className="text-sm text-muted">
          برای دسترسی به درس‌نامه‌ها، بانک سؤال، فلش‌کارت‌های SM-2 و بخش شب امتحان این درس، ابتدا از صفحه کاتالوگ درخواست فعال‌سازی اشتراک ثبت کن تا مدیر دسترسی تو را باز کند.
        </p>
        <div className="space-y-2 pt-2">
          <h3 className="text-sm font-bold">سرفصل‌های این درس ({chapters.length} فصل):</h3>
          {chapters.map((ch, i) => (
            <div key={ch.id} className="rounded-2xl border border-line bg-paper p-3 text-sm">
              <p className="font-bold">
                فصل {i + 1}: {ch.title}
              </p>
              {ch.preview_summary && (
                <p className="mt-1 text-xs text-muted">{ch.preview_summary}</p>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  }

  const daysUntilExam = examDate
    ? Math.ceil((new Date(`${examDate}T00:00:00`).getTime() - Date.now()) / 86400_000)
    : null;

  const tabs: Array<{ key: TabKey; label: string; icon: typeof BookOpen }> = [
    { key: "study", label: "درس‌نامه", icon: BookOpen },
    { key: "questions", label: "بانک سؤال", icon: HelpCircle },
    { key: "flashcards", label: `فلش‌کارت (${dueCount})`, icon: Layers },
    { key: "shadow", label: "حریف سایه", icon: Swords },
    { key: "exam_night", label: "شب امتحان", icon: MoonStar },
    { key: "planner", label: "روزشمار", icon: CalendarClock },
  ];

  const activeShadowQ = autoGradableQuestions[shadowIdx];
  const shadowPercent =
    shadowAnswered > 0 ? Math.round((shadowCorrect / shadowAnswered) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="بخش‌های محیط مطالعه درس"
          className="flex flex-wrap gap-2"
        >
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.key)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border px-3.5 text-xs font-bold ${
                  active
                    ? "border-brand bg-brand text-white dark:text-paper"
                    : "border-line bg-surface text-muted hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {t.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-pressed={focusMode}
          onClick={() => setFocusMode((v) => !v)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-line bg-surface px-3.5 text-xs font-bold"
        >
          {focusMode ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
          {focusMode ? "خروج از حالت تمرکز" : "حالت تمرکز"}
        </button>
      </div>

      {!focusMode && chapters.length > 0 && (tab === "study" || tab === "questions") && (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="chapter-filter" className="text-xs font-bold text-muted">
            فصل انتخابی:
          </label>
          <select
            id="chapter-filter"
            value={selectedChapter}
            onChange={(e) => setSelectedChapter(e.target.value)}
            className="min-h-[44px] rounded-xl border border-line bg-surface px-3 text-sm font-bold"
          >
            <option value="">همه فصل‌ها</option>
            {chapters.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* TAB 1: STUDY SECTIONS */}
      {tab === "study" && (
        <section className="space-y-4">
          {chapterSections.length === 0 ? (
            <p className="rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
              هنوز بخش مطالعه‌ای برای این فصل منتشر نشده است.
            </p>
          ) : (
            chapterSections.map((s) => (
              <article key={s.id} className="space-y-3 rounded-3xl border border-line bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-extrabold">{s.title}</h3>
                  <span className="rounded-full bg-paper px-3 py-1 text-xs font-bold text-muted">
                    {s.section_type}
                  </span>
                </div>
                <MarkdownView content={s.content_md} />
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
                  <span>منبع دقیق: {s.source_ref}</span>
                  {s.is_uncertain && (
                    <span className="inline-flex items-center gap-1 font-bold text-amber">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      نیازمند بررسی دقیق‌تر منبع
                    </span>
                  )}
                </div>
              </article>
            ))
          )}
        </section>
      )}

      {/* TAB 2: QUESTION BANK (SERVER-SIDE ANTI-LEAK GRADING) */}
      {tab === "questions" && (
        <section className="space-y-4">
          {chapterQuestions.length === 0 ? (
            <p className="rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
              هنوز سؤالی برای این فصل منتشر نشده است.
            </p>
          ) : (
            chapterQuestions.map((q, idx) => {
              const res = gradeResult[q.id];
              const isBusy = gradingId === q.id;
              const options = Array.isArray(q.prompt_payload?.options)
                ? (q.prompt_payload.options as Array<{ id: string; text: string }>)
                : [];
              return (
                <article key={q.id} className="space-y-3 rounded-3xl border border-line bg-surface p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-muted">
                    <span className="font-bold">
                      سؤال {idx + 1} — {Q_TYPE_LABELS[q.q_type] ?? q.q_type}
                    </span>
                    <span>منبع: {q.source_ref}</span>
                  </div>
                  <p className="text-sm font-bold leading-7">{q.prompt}</p>

                  {q.q_type === "mcq" && options.length > 0 && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {options.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isBusy}
                          onClick={() => submitGrade(q.id, { option_id: opt.id })}
                          className="min-h-[44px] rounded-xl border border-line bg-paper px-3 py-2 text-right text-sm hover:border-brand disabled:opacity-60"
                        >
                          <strong className="ml-1">{opt.id})</strong> {opt.text}
                        </button>
                      ))}
                    </div>
                  )}

                  {q.q_type === "true_false" && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => submitGrade(q.id, { answer: true })}
                        className="min-h-[44px] flex-1 rounded-xl border border-line bg-paper text-sm font-bold disabled:opacity-60"
                      >
                        درست
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => submitGrade(q.id, { answer: false })}
                        className="min-h-[44px] flex-1 rounded-xl border border-line bg-paper text-sm font-bold disabled:opacity-60"
                      >
                        غلط
                      </button>
                    </div>
                  )}

                  {(q.q_type === "fill_blank" || q.q_type === "descriptive") && (
                    <div className="space-y-2">
                      <label htmlFor={`ans-${q.id}`} className="block text-xs font-bold text-muted">
                        {q.q_type === "descriptive" ? "پاسخ تشریحی شما:" : "پاسخ جای خالی:"}
                      </label>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        {q.q_type === "descriptive" ? (
                          <textarea
                            id={`ans-${q.id}`}
                            rows={3}
                            value={textAnswers[q.id] ?? ""}
                            onChange={(e) =>
                              setTextAnswers((p) => ({ ...p, [q.id]: e.target.value }))
                            }
                            placeholder="پاسخ خود را بنویسید..."
                            className="flex-1 rounded-xl border border-line bg-paper p-3 text-sm"
                          />
                        ) : (
                          <input
                            id={`ans-${q.id}`}
                            type="text"
                            value={textAnswers[q.id] ?? ""}
                            onChange={(e) =>
                              setTextAnswers((p) => ({ ...p, [q.id]: e.target.value }))
                            }
                            placeholder="کلمه یا عبارت جای خالی..."
                            className="min-h-[44px] flex-1 rounded-xl border border-line bg-paper px-3 text-sm"
                          />
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => submitGrade(q.id, { text: textAnswers[q.id] ?? "" })}
                          className="min-h-[44px] rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-60 dark:text-paper"
                        >
                          {isBusy ? "در حال بررسی..." : "ثبت و بررسی"}
                        </button>
                      </div>
                    </div>
                  )}

                  {res && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`rounded-2xl border p-3 text-xs ${
                        res.error
                          ? "border-amber/40 bg-amber/10 text-ink"
                          : res.needs_self_review
                            ? "border-progress/40 bg-progress/10 text-ink"
                            : res.is_correct
                              ? "border-emerald-600/40 bg-emerald-600/10 text-emerald-900 dark:text-emerald-200"
                              : "border-amber/40 bg-amber/10 text-ink"
                      }`}
                    >
                      {res.error ? (
                        <p className="font-bold">{res.error}</p>
                      ) : (
                        <>
                          <p className="flex items-center gap-1 font-bold">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            {res.needs_self_review
                              ? "پاسخ تشریحی ثبت شد — با توضیح زیر مقایسه کن:"
                              : res.is_correct
                                ? "پاسخ درست است!"
                                : "پاسخ نادرست است."}
                          </p>
                          {res.explanation && <p className="mt-1 leading-6">{res.explanation}</p>}
                          {typeof res.remaining_attempts === "number" && (
                            <p className="mt-1 text-[11px] text-muted">
                              تلاش‌های باقی‌مانده این ساعت: {res.remaining_attempts}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}

      {/* TAB 3: REAL DB-PERSISTED SM-2 FLASHCARDS */}
      {tab === "flashcards" && (
        <section className="space-y-4 rounded-3xl border border-line bg-surface p-6">
          {sortedFlashcards.length === 0 ? (
            <p className="text-sm text-muted">هنوز فلش‌کارتی برای این درس ثبت نشده است.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span>
                  کارت {cardIdx + 1} از {sortedFlashcards.length} (سررسیدشده: {dueCount})
                </span>
                <span>منبع: {sortedFlashcards[cardIdx]?.source_ref}</span>
              </div>
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="flex min-h-[180px] w-full flex-col items-center justify-center rounded-2xl border border-line bg-paper p-6 text-center"
              >
                <span className="mb-2 text-[11px] font-bold text-muted">
                  {flipped ? "پشت کارت (پاسخ)" : "روی کارت (برای دیدن پاسخ لمس کن)"}
                </span>
                <p className="text-base font-bold leading-8">
                  {flipped
                    ? sortedFlashcards[cardIdx]?.back_text
                    : sortedFlashcards[cardIdx]?.front_text}
                </p>
              </button>
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  disabled={cardSaving}
                  onClick={() => rateFlashcard(1)}
                  className="min-h-[44px] rounded-xl border border-line bg-paper text-xs font-bold disabled:opacity-60"
                >
                  دوباره
                </button>
                <button
                  type="button"
                  disabled={cardSaving}
                  onClick={() => rateFlashcard(3)}
                  className="min-h-[44px] rounded-xl border border-line bg-paper text-xs font-bold disabled:opacity-60"
                >
                  سخت
                </button>
                <button
                  type="button"
                  disabled={cardSaving}
                  onClick={() => rateFlashcard(4)}
                  className="min-h-[44px] rounded-xl bg-brand/15 text-xs font-bold text-brand disabled:opacity-60"
                >
                  خوب
                </button>
                <button
                  type="button"
                  disabled={cardSaving}
                  onClick={() => rateFlashcard(5)}
                  className="min-h-[44px] rounded-xl bg-brand text-xs font-bold text-white disabled:opacity-60 dark:text-paper"
                >
                  آسان
                </button>
              </div>
              {cardNotice && (
                <p role="status" aria-live="polite" className="text-xs font-bold text-brand">
                  {cardNotice}
                </p>
              )}
            </>
          )}
        </section>
      )}

      {/* TAB 4: REAL QUESTION-BASED SHADOW BATTLE */}
      {tab === "shadow" && (
        <section className="space-y-4 rounded-3xl border border-line bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold">مسابقه «حریف سایه» (بر پایه سؤالات واقعی درس)</h2>
            <span className="text-xs font-bold text-muted">
              {shadowBenchmark.attempt_count > 0
                ? `میانگین ثبت‌شده کلاس: ${shadowBenchmark.avg_score_percent}% | رکورد برتر: ${shadowBenchmark.top_score_percent}%`
                : "هنوز رکوردی برای این درس ثبت نشده — اولین رکورد واقعی را بساز"}
            </span>
          </div>

          {autoGradableQuestions.length === 0 ? (
            <p className="text-sm text-muted">
              برای شروع حریف سایه باید حداقل یک سؤال چهارگزینه‌ای، درست/غلط یا جای‌خالی منتشرشده در این درس وجود داشته باشد.
            </p>
          ) : !activeShadowQ ? (
            <div className="space-y-3 rounded-2xl border border-brand/30 bg-paper p-5">
              <p className="text-base font-extrabold">
                پایان دور! امتیاز واقعی تو: {shadowCorrect} از {shadowAnswered} ({shadowPercent}%)
              </p>
              {shadowBenchmark.attempt_count > 0 && (
                <p className="text-sm text-muted">
                  {shadowPercent >= shadowBenchmark.avg_score_percent
                    ? "عملکردت بالاتر یا هم‌سطح میانگین ثبت‌شده کلاس است!"
                    : "کمی تمرین بیشتر روی فصل‌ها نمره‌ات را از میانگین کلاس جلو می‌اندازد."}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setShadowIdx(0);
                  setShadowCorrect(0);
                  setShadowAnswered(0);
                }}
                className="min-h-[44px] rounded-xl bg-brand px-4 text-sm font-bold text-white dark:text-paper"
              >
                شروع دور جدید
              </button>
            </div>
          ) : (
            <div className="space-y-4 rounded-2xl border border-line bg-paper p-5">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>
                  سؤال {shadowIdx + 1} از {autoGradableQuestions.length}
                </span>
                <span>پاسخ‌های درست تا الان: {shadowCorrect}</span>
              </div>
              <p className="text-sm font-bold leading-7">{activeShadowQ.prompt}</p>

              {activeShadowQ.q_type === "mcq" &&
                Array.isArray(activeShadowQ.prompt_payload?.options) && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(
                      activeShadowQ.prompt_payload.options as Array<{ id: string; text: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={shadowBusy}
                        onClick={() => submitShadowAnswer(activeShadowQ, { option_id: opt.id })}
                        className="min-h-[44px] rounded-xl border border-line bg-surface px-3 py-2 text-right text-sm hover:border-brand disabled:opacity-60"
                      >
                        <strong className="ml-1">{opt.id})</strong> {opt.text}
                      </button>
                    ))}
                  </div>
                )}

              {activeShadowQ.q_type === "true_false" && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={shadowBusy}
                    onClick={() => submitShadowAnswer(activeShadowQ, { answer: true })}
                    className="min-h-[44px] flex-1 rounded-xl border border-line bg-surface text-sm font-bold disabled:opacity-60"
                  >
                    درست
                  </button>
                  <button
                    type="button"
                    disabled={shadowBusy}
                    onClick={() => submitShadowAnswer(activeShadowQ, { answer: false })}
                    className="min-h-[44px] flex-1 rounded-xl border border-line bg-surface text-sm font-bold disabled:opacity-60"
                  >
                    غلط
                  </button>
                </div>
              )}

              {activeShadowQ.q_type === "fill_blank" && (
                <div className="flex gap-2">
                  <input
                    aria-label="پاسخ جای خالی در حریف سایه"
                    type="text"
                    value={textAnswers[activeShadowQ.id] ?? ""}
                    onChange={(e) =>
                      setTextAnswers((p) => ({ ...p, [activeShadowQ.id]: e.target.value }))
                    }
                    className="min-h-[44px] flex-1 rounded-xl border border-line bg-surface px-3 text-sm"
                    placeholder="پاسخ را بنویس..."
                  />
                  <button
                    type="button"
                    disabled={shadowBusy}
                    onClick={() =>
                      submitShadowAnswer(activeShadowQ, {
                        text: textAnswers[activeShadowQ.id] ?? "",
                      })
                    }
                    className="min-h-[44px] rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-60 dark:text-paper"
                  >
                    ثبت
                  </button>
                </div>
              )}

              {shadowError && (
                <p role="alert" aria-live="polite" className="text-xs font-bold text-amber">
                  {shadowError}
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 5: EXAM NIGHT */}
      {tab === "exam_night" && (
        <section className="space-y-3">
          {examNightItems.length === 0 ? (
            <p className="rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
              هنوز موردی برای بخش شب امتحان منتشر نشده است.
            </p>
          ) : (
            examNightItems.map((item) => (
              <article key={item.id} className="space-y-2 rounded-3xl border border-line bg-surface p-5">
                <span className="inline-block rounded-full bg-paper px-3 py-1 text-xs font-bold text-brand">
                  {EXAM_NIGHT_LABELS[item.kind] ?? item.kind}
                </span>
                <MarkdownView content={item.content_md} />
                <p className="text-xs text-muted">منبع دقیق: {item.source_ref}</p>
              </article>
            ))
          )}
        </section>
      )}

      {/* TAB 6: EXAM COUNTDOWN (PERSISTED + HONEST PAST-DATE WARNING) */}
      {tab === "planner" && (
        <section className="space-y-4 rounded-3xl border border-line bg-surface p-6">
          <h2 className="text-lg font-extrabold">روزشمار امتحان</h2>
          <div className="space-y-1">
            <label htmlFor="exam-date-input" className="block text-xs font-bold text-muted">
              تاریخ امتحان (میلادی — ذخیره روی مرورگر شما):
            </label>
            <input
              id="exam-date-input"
              type="date"
              dir="ltr"
              value={examDate}
              onChange={(e) => handleExamDateChange(e.target.value)}
              className="min-h-[44px] rounded-xl border border-line bg-paper px-3 text-sm"
            />
          </div>
          {daysUntilExam !== null && (
            <p
              role="status"
              aria-live="polite"
              className={`rounded-2xl p-4 text-sm font-bold ${
                daysUntilExam < 0
                  ? "border border-amber/40 bg-amber/10 text-amber"
                  : "bg-brand/10 text-brand"
              }`}
            >
              {daysUntilExam < 0
                ? `تاریخ انتخاب‌شده ${Math.abs(daysUntilExam)} روز گذشته است. تاریخ امتحان بعدی را تنظیم کن.`
                : daysUntilExam === 0
                  ? "امتحان همین امروز است! موفق باشی."
                  : `${daysUntilExam} روز تا امتحان «${courseTitle}» باقی مانده است.`}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
