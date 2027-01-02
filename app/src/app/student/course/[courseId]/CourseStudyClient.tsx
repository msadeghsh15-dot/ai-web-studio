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
  PlusCircle,
  Save,
  Swords,
} from "@/components/AppIcon";
import MarkdownView from "@/components/MarkdownView";
import AdvancedQuestionWidget from "@/components/AdvancedQuestionWidget";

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
type UserNoteRow = { section_id: string; note_md: string };
type UserFlashcardRow = {
  id: string;
  front_text: string;
  back_text: string;
  submitted_for_official: boolean;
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
  userNotes: UserNoteRow[];
  userFlashcards: UserFlashcardRow[];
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
  userNotes,
  userFlashcards: initialUserCards,
  examNightItems,
  shadowBenchmark: initialBenchmark,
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

  // Personal notes per study section (backed by user_notes)
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const n of userNotes) map[n.section_id] = n.note_md;
    return map;
  });
  const [noteSavingId, setNoteSavingId] = useState<string | null>(null);
  const [noteStatus, setNoteStatus] = useState<Record<string, string>>({});

  // Question grading state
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

  // Real SM-2 Flashcards + Personal Flashcards
  const [reviewMap, setReviewMap] = useState<Record<string, FlashcardReviewRow>>(() => {
    const map: Record<string, FlashcardReviewRow> = {};
    for (const r of flashcardReviews) map[r.flashcard_id] = r;
    return map;
  });
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [cardSaving, setCardSaving] = useState(false);
  const [cardNotice, setCardNotice] = useState<string | null>(null);

  const [personalCards, setPersonalCards] = useState<UserFlashcardRow[]>(initialUserCards);
  const [newFront, setNewFront] = useState("");
  const [newBack, setNewBack] = useState("");
  const [submitOfficial, setSubmitOfficial] = useState(false);
  const [personalCardSaving, setPersonalCardSaving] = useState(false);
  const [personalCardMsg, setPersonalCardMsg] = useState<string | null>(null);

  // Server-issued Shadow Battle session (0008 migration)
  const autoGradableQuestions = useMemo(
    () =>
      questions.filter((q) =>
        ["mcq", "true_false", "fill_blank", "matching", "ordering", "image_hotspot", "image"].includes(
          q.q_type
        )
      ),
    [questions]
  );
  const [benchmark, setBenchmark] = useState(initialBenchmark);
  const [shadowSessionId, setShadowSessionId] = useState<string | null>(null);
  const [shadowQuestionIds, setShadowQuestionIds] = useState<string[]>([]);
  const [shadowStarting, setShadowStarting] = useState(false);
  const [shadowIdx, setShadowIdx] = useState(0);
  const [shadowCorrect, setShadowCorrect] = useState(0);
  const [shadowAnswered, setShadowAnswered] = useState(0);
  const [shadowBusy, setShadowBusy] = useState(false);
  const [shadowSaved, setShadowSaved] = useState(false);

  const shadowQuestions = useMemo(() => {
    if (shadowQuestionIds.length === 0) return [];
    const byId = new Map(questions.map((q) => [q.id, q]));
    return shadowQuestionIds.map((id) => byId.get(id)).filter((q): q is Question => Boolean(q));
  }, [questions, shadowQuestionIds]);
  const [savedNotes, setSavedNotes] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const n of userNotes) map[n.section_id] = n.note_md;
    return map;
  });
  const [shadowError, setShadowError] = useState<string | null>(null);

  // Exam countdown persisted in localStorage per course
  const storageKey = `darsyar_exam_date_${courseId}`;
  const [examDate, setExamDate] = useState("");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) setExamDate(saved);
    } catch {
      // ignore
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

  async function saveSectionNote(sectionId: string) {
    setNoteSavingId(sectionId);
    setNoteStatus((p) => ({ ...p, [sectionId]: "" }));
    try {
      const res = await fetch("/api/student/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sectionId, noteMd: noteDrafts[sectionId] ?? "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNoteStatus((p) => ({ ...p, [sectionId]: data.error ?? "خطا در ذخیره یادداشت." }));
      } else {
        setSavedNotes((p) => ({ ...p, [sectionId]: noteDrafts[sectionId] ?? "" }));
        setNoteStatus((p) => ({
          ...p,
          [sectionId]: data.deleted ? "یادداشت پاک شد." : "یادداشت شخصی ذخیره شد.",
        }));
      }
    } catch {
      setNoteStatus((p) => ({ ...p, [sectionId]: "ارتباط با سرور برقرار نشد." }));
    } finally {
      setNoteSavingId(null);
    }
  }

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

  async function handleCreatePersonalCard(e: React.FormEvent) {
    e.preventDefault();
    if (personalCardSaving) return;
    setPersonalCardSaving(true);
    setPersonalCardMsg(null);
    try {
      const res = await fetch("/api/student/user-flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          frontText: newFront,
          backText: newBack,
          submitOfficial,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPersonalCardMsg(data.error ?? "ثبت فلش‌کارت شخصی با خطا مواجه شد.");
      } else {
        setPersonalCards((prev) => [
          {
            id: String(data.id ?? Date.now()),
            front_text: newFront.trim(),
            back_text: newBack.trim(),
            submitted_for_official: submitOfficial,
          },
          ...prev,
        ]);
        setNewFront("");
        setNewBack("");
        setSubmitOfficial(false);
        setPersonalCardMsg("فلش‌کارت شخصی شما ذخیره شد.");
      }
    } catch {
      setPersonalCardMsg("ارتباط با سرور برقرار نشد.");
    } finally {
      setPersonalCardSaving(false);
    }
  }

  async function startShadowRound() {
    if (shadowStarting) return;
    setShadowStarting(true);
    setShadowError(null);
    setShadowSaved(false);
    try {
      const res = await fetch("/api/student/shadow/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.session_id || !Array.isArray(data.question_ids)) {
        setShadowError(data.error ?? "شروع نشست مسابقه با خطا مواجه شد.");
        return;
      }
      setShadowSessionId(String(data.session_id));
      setShadowQuestionIds(data.question_ids.map(String));
      setShadowIdx(0);
      setShadowCorrect(0);
      setShadowAnswered(0);
    } catch {
      setShadowError("ارتباط با سرور برقرار نشد.");
    } finally {
      setShadowStarting(false);
    }
  }

  async function submitShadowAnswer(question: Question, submitted: Record<string, unknown>) {
    if (shadowBusy || !shadowSessionId) return;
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
        const nextCorrect = shadowCorrect + (data.is_correct ? 1 : 0);
        const nextAnswered = shadowAnswered + 1;
        const nextIdx = shadowIdx + 1;
        setShadowCorrect(nextCorrect);
        setShadowAnswered(nextAnswered);
        setShadowIdx(nextIdx);

        // Finalize server-issued Shadow Battle session once all assigned questions are answered
        if (nextIdx >= shadowQuestions.length) {
          const submitRes = await fetch("/api/student/shadow/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId: shadowSessionId }),
          });
          const submitData = await submitRes.json().catch(() => null);
          if (submitRes.ok && submitData?.benchmark) {
            setBenchmark(submitData.benchmark);
            setShadowSaved(true);
          } else if (!submitRes.ok) {
            setShadowError(submitData?.error ?? "ثبت رکورد مسابقه با خطا مواجه شد.");
          }
        }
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

  const activeShadowQ = shadowQuestions[shadowIdx];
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

      {/* TAB 1: STUDY SECTIONS + PERSONAL NOTES */}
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

                {!focusMode && (
                  <div className="space-y-2 rounded-2xl border border-line/70 bg-paper p-3">
                    <label
                      htmlFor={`note-${s.id}`}
                      className="block text-xs font-bold text-muted"
                    >
                      یادداشت شخصی تو برای این بخش (فقط برای خودت قابل مشاهده است):
                    </label>
                    <textarea
                      id={`note-${s.id}`}
                      rows={2}
                      maxLength={5000}
                      value={noteDrafts[s.id] ?? ""}
                      onChange={(e) =>
                        setNoteDrafts((p) => ({ ...p, [s.id]: e.target.value }))
                      }
                      placeholder="نکته مهم یا خلاصه شخصی خودت را اینجا بنویس..."
                      className="w-full rounded-xl border border-line bg-surface p-2.5 text-xs"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={noteSavingId === s.id}
                          onClick={() => saveSectionNote(s.id)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-brand px-3.5 text-xs font-bold text-white disabled:opacity-60 dark:text-paper"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          {noteSavingId === s.id
                            ? "در حال ذخیره..."
                            : (noteDrafts[s.id] ?? "") !== (savedNotes[s.id] ?? "")
                              ? "ذخیره تغییرات یادداشت *"
                              : "ذخیره یادداشت"}
                        </button>
                        <span className="text-[11px] text-muted" dir="ltr">
                          {(noteDrafts[s.id] ?? "").length}/5000
                        </span>
                      </div>
                      {noteStatus[s.id] && (
                        <span role="status" aria-live="polite" className="text-xs font-bold text-brand">
                          {noteStatus[s.id]}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </article>
            ))
          )}
        </section>
      )}

      {/* TAB 2: QUESTION BANK */}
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

                  {(q.q_type === "image" ||
                    q.q_type === "matching" ||
                    q.q_type === "ordering" ||
                    q.q_type === "image_hotspot") && (
                    <AdvancedQuestionWidget
                      questionId={q.id}
                      qType={q.q_type}
                      promptPayload={q.prompt_payload}
                      isBusy={isBusy}
                      onSubmit={(submitted) => submitGrade(q.id, submitted)}
                    />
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

      {/* TAB 3: REAL SM-2 FLASHCARDS + PERSONAL FLASHCARDS */}
      {tab === "flashcards" && (
        <div className="space-y-6">
          <section className="space-y-4 rounded-3xl border border-line bg-surface p-6">
            <h2 className="text-base font-extrabold">فلش‌کارت‌های رسمی درس (مرور فاصله‌دار SM-2)</h2>
            {sortedFlashcards.length === 0 ? (
              <p className="text-sm text-muted">هنوز فلش‌کارت رسمی برای این درس ثبت نشده است.</p>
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
                  aria-pressed={flipped}
                  className="flip-scene block w-full text-center focus-visible:outline-none"
                >
                  <div className={`flip-card ${flipped ? "is-flipped" : ""}`}>
                    <div className="flip-face rounded-2xl border border-line bg-paper p-6 shadow-sm">
                      <span className="mb-2 text-[11px] font-bold text-muted">
                        روی کارت (برای دیدن پاسخ لمس کن)
                      </span>
                      <p className="text-base font-bold leading-8">
                        {sortedFlashcards[cardIdx]?.front_text}
                      </p>
                    </div>
                    <div className="flip-face flip-face-back rounded-2xl border border-brand/40 bg-surface p-6 shadow-md">
                      <span className="mb-2 text-[11px] font-bold text-brand">
                        پشت کارت (پاسخ)
                      </span>
                      <p className="text-base font-bold leading-8">
                        {sortedFlashcards[cardIdx]?.back_text}
                      </p>
                    </div>
                  </div>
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

          <section className="space-y-4 rounded-3xl border border-line bg-surface p-6">
            <h2 className="flex items-center gap-1.5 text-base font-extrabold">
              <PlusCircle className="h-4 w-4 text-brand" aria-hidden="true" />
              فلش‌کارت‌های شخصی من ({personalCards.length})
            </h2>
            <form onSubmit={handleCreatePersonalCard} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="uf-front" className="mb-1 block text-xs font-bold text-muted">
                    روی کارت (سؤال / مفهوم):
                  </label>
                  <input
                    id="uf-front"
                    type="text"
                    required
                    minLength={2}
                    maxLength={1000}
                    value={newFront}
                    onChange={(e) => setNewFront(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="uf-back" className="mb-1 block text-xs font-bold text-muted">
                    پشت کارت (پاسخ کوتاه):
                  </label>
                  <input
                    id="uf-back"
                    type="text"
                    required
                    minLength={2}
                    maxLength={2000}
                    value={newBack}
                    onChange={(e) => setNewBack(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm"
                  />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-muted">
                <input
                  type="checkbox"
                  checked={submitOfficial}
                  onChange={(e) => setSubmitOfficial(e.target.checked)}
                  className="h-4 w-4"
                />
                پیشنهاد برای افزودن به فلش‌کارت‌های رسمی درس (پس از بررسی مدیر)
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={personalCardSaving}
                  className="min-h-[44px] rounded-xl bg-brand px-4 text-xs font-bold text-white disabled:opacity-60 dark:text-paper"
                >
                  {personalCardSaving ? "در حال ثبت..." : "افزودن فلش‌کارت شخصی"}
                </button>
                {personalCardMsg && (
                  <span role="status" aria-live="polite" className="text-xs font-bold text-brand">
                    {personalCardMsg}
                  </span>
                )}
              </div>
            </form>

            {personalCards.length > 0 && (
              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                {personalCards.map((c) => (
                  <div key={c.id} className="card-interactive rounded-2xl border border-line bg-paper p-3 text-xs">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-bold text-brand">
                        شخصی
                      </span>
                      {c.submitted_for_official && (
                        <span className="text-[10px] font-bold text-progress">پیشنهاد رسمی</span>
                      )}
                    </div>
                    <p className="font-bold text-ink">{c.front_text}</p>
                    <p className="mt-1 text-muted">{c.back_text}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: REAL SHADOW BATTLE WITH SERVER-VERIFIED PERSISTENCE */}
      {tab === "shadow" && (
        <section className="space-y-4 rounded-3xl border border-line bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold">مسابقه «حریف سایه» (بر پایه سؤالات واقعی درس)</h2>
            <span className="text-xs font-bold text-muted">
              {benchmark.attempt_count > 0
                ? `میانگین ثبت‌شده کلاس (${benchmark.attempt_count} دور): ${benchmark.avg_score_percent}% | رکورد برتر: ${benchmark.top_score_percent}%`
                : "هنوز رکوردی برای این درس ثبت نشده — اولین رکورد واقعی را بساز"}
            </span>
          </div>

          {autoGradableQuestions.length === 0 ? (
            <p className="text-sm text-muted">
              برای شروع حریف سایه باید حداقل یک سؤال قابل تصحیح خودکار منتشرشده در این درس وجود داشته باشد.
            </p>
          ) : !shadowSessionId ? (
            <div className="space-y-3 rounded-2xl border border-line bg-paper p-5">
              <p className="text-sm leading-7 text-muted">
                در هر دور، سرور تا ۱۰ سؤال تصادفی از این درس را قفل می‌کند و پس از پایان پاسخ‌ها، نمره واقعی تو را با میانگین ثبت‌شده کلاس می‌سنجد.
              </p>
              <button
                type="button"
                disabled={shadowStarting}
                onClick={startShadowRound}
                className="btn-luxury-primary min-h-[44px] rounded-xl px-5 text-sm font-bold disabled:opacity-60"
              >
                {shadowStarting ? "در حال دریافت سؤالات از سرور..." : "شروع دور جدید حریف سایه"}
              </button>
              {(activeShadowQ.q_type === "image" ||
                activeShadowQ.q_type === "matching" ||
                activeShadowQ.q_type === "ordering" ||
                activeShadowQ.q_type === "image_hotspot") && (
                <AdvancedQuestionWidget
                  questionId={activeShadowQ.id}
                  qType={activeShadowQ.q_type}
                  promptPayload={activeShadowQ.prompt_payload}
                  isBusy={shadowBusy}
                  onSubmit={(submitted) => submitShadowAnswer(activeShadowQ, submitted)}
                />
              )}

              {shadowError && (
                <p role="alert" aria-live="polite" className="text-xs font-bold text-amber">
                  {shadowError}
                </p>
              )}
            </div>
          ) : !activeShadowQ ? (
            <div className="animate-celebrate space-y-3 rounded-2xl border border-brand/30 bg-paper p-5">
              <p className="text-base font-extrabold">
                پایان دور! امتیاز واقعی تو: {shadowCorrect} از {shadowAnswered} ({shadowPercent}%)
              </p>
              {shadowSaved && (
                <p role="status" aria-live="polite" className="text-xs font-bold text-brand">
                  رکورد تو پس از راستی‌آزمایی سمت سرور در دیتابیس ثبت و میانگین کلاس به‌روزرسانی شد.
                </p>
              )}
              {shadowError && (
                <p role="alert" aria-live="polite" className="text-xs font-bold text-amber">
                  {shadowError}
                </p>
              )}
              {benchmark.attempt_count > 0 && (
                <p className="text-sm text-muted">
                  {shadowPercent >= benchmark.avg_score_percent
                    ? "عملکردت بالاتر یا هم‌سطح میانگین ثبت‌شده کلاس است!"
                    : "کمی تمرین بیشتر روی فصل‌ها نمره‌ات را از میانگین کلاس جلو می‌اندازد."}
                </p>
              )}
              <button
                type="button"
                disabled={shadowStarting}
                onClick={startShadowRound}
                className="min-h-[44px] rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-60 dark:text-paper"
              >
                {shadowStarting ? "در حال شروع دور جدید..." : "شروع دور جدید"}
              </button>
            </div>
          ) : (
            <div className="space-y-4 rounded-2xl border border-line bg-paper p-5">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>
                  سؤال {shadowIdx + 1} از {shadowQuestions.length}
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

      {/* TAB 6: EXAM COUNTDOWN */}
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
