import { notFound, redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import StudentBottomNav from "@/components/StudentBottomNav";
import CourseStudyClient from "./CourseStudyClient";

export default async function StudentCoursePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/auth/login?next=/student/course/${courseId}`);
  }

  const { data: course } = await supabase
    .from("courses")
    .select("id, title")
    .eq("id", courseId)
    .eq("status", "published")
    .maybeSingle();

  if (!course) {
    notFound();
  }

  const nowIso = new Date().toISOString();
  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("id, expires_at")
    .eq("user_id", user.id)
    .eq("course_id", courseId)
    .is("revoked_at", null)
    .lte("starts_at", nowIso)
    .gt("expires_at", nowIso)
    .maybeSingle();

  const hasActiveSubscription = Boolean(enrollment);

  if (hasActiveSubscription) {
    await supabase.rpc("log_course_visit", { p_course_id: courseId });
  }

  const [chaptersRes, sectionsRes, questionsRes, flashcardsRes, examNightRes] = await Promise.all([
    supabase
      .from("chapters")
      .select("id, title, preview_summary")
      .eq("course_id", courseId)
      .eq("status", "published")
      .order("sort_order"),
    hasActiveSubscription
      ? supabase
          .from("study_sections")
          .select("id, chapter_id, section_type, title, content_md, source_ref, is_uncertain")
          .eq("course_id", courseId)
          .eq("status", "published")
          .order("sort_order")
      : Promise.resolve({ data: [] }),
    hasActiveSubscription
      ? supabase
          .from("question_prompts")
          .select("id, chapter_id, q_type, prompt, prompt_payload, source_ref, is_uncertain")
          .eq("course_id", courseId)
          .eq("status", "published")
      : Promise.resolve({ data: [] }),
    hasActiveSubscription
      ? supabase
          .from("flashcards")
          .select("id, chapter_id, front_text, back_text, is_bidirectional, source_ref")
          .eq("course_id", courseId)
          .eq("status", "published")
      : Promise.resolve({ data: [] }),
    hasActiveSubscription
      ? supabase
          .from("exam_night_items")
          .select("id, kind, content_md, source_ref")
          .eq("course_id", courseId)
          .eq("status", "published")
      : Promise.resolve({ data: [] }),
  ]);

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 pb-24 pt-8">
      <header className="rounded-3xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-extrabold">{course.title}</h1>
        <p className="mt-1 text-xs text-muted">
          {hasActiveSubscription
            ? `اشتراک فعال تا ${new Date(enrollment!.expires_at).toLocaleDateString("fa-IR")}`
            : "پیش‌نمایش قفل‌شده — برای باز شدن دسترسی با مدیر هماهنگ کن"}
        </p>
      </header>

      <CourseStudyClient
        courseId={course.id}
        courseTitle={course.title}
        hasActiveSubscription={hasActiveSubscription}
        expiresAt={enrollment?.expires_at ?? null}
        chapters={chaptersRes.data ?? []}
        sections={sectionsRes.data ?? []}
        questions={questionsRes.data ?? []}
        flashcards={flashcardsRes.data ?? []}
        examNightItems={examNightRes.data ?? []}
      />

      <StudentBottomNav />
    </main>
  );
}
