import { z } from "zod";

const SourceRefSchema = z
  .string()
  .trim()
  .min(3, "محل منبع (source_ref) برای هر مورد الزامی است.")
  .max(240, "محل منبع نباید بیش از ۲۴۰ کاراکتر باشد.");

const StudySectionImportSchema = z
  .object({
    section_type: z.string().trim().min(2).max(60),
    title: z.string().trim().min(2).max(200),
    content_md: z.string().trim().min(5).max(30000),
    asset_path: z.string().trim().max(300).optional().nullable(),
    source_ref: SourceRefSchema,
    is_uncertain: z.boolean().default(false),
    uncertain_note: z.string().trim().max(500).optional().default(""),
    sort_order: z.number().int().min(0).max(10000).optional().default(0),
  })
  .strict();

const McqOptionSchema = z
  .object({
    id: z.string().trim().min(1).max(16),
    text: z.string().trim().min(1).max(500),
  })
  .strict();

/**
 * Supported auto-gradable & reviewable question types with strict per-type payload contracts
 * (Muse Round 4 + Round 5 fix: rejects empty options or mismatched keys at import time).
 */
const QuestionImportSchema = z
  .object({
    q_type: z.enum(["mcq", "true_false", "fill_blank", "descriptive"]),
    prompt: z.string().trim().min(3).max(4000),
    asset_path: z.string().trim().max(300).optional().nullable(),
    prompt_payload: z.record(z.unknown()).default({}),
    correct_payload: z.record(z.unknown()),
    explanation: z.string().trim().max(3000).default(""),
    is_important: z.boolean().default(false),
    source_ref: SourceRefSchema,
    is_uncertain: z.boolean().default(false),
    uncertain_note: z.string().trim().max(500).optional().default(""),
  })
  .strict()
  .superRefine((q, ctx) => {
    if (q.q_type === "mcq") {
      const optionsResult = z
        .array(McqOptionSchema)
        .min(2, "سؤال چهارگزینه‌ای باید حداقل ۲ گزینه داشته باشد.")
        .max(8)
        .safeParse(q.prompt_payload.options);

      if (!optionsResult.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["prompt_payload", "options"],
          message: "سؤال MCQ باید آرایه معتبر options با حداقل ۲ گزینه داشته باشد.",
        });
        return;
      }

      const correctId = String(
        q.correct_payload.correct_option_id ?? q.correct_payload.answer ?? ""
      ).trim();
      const optionIds = new Set(optionsResult.data.map((o) => o.id));
      if (!correctId || !optionIds.has(correctId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["correct_payload"],
          message: "شناسه گزینه صحیح در کلید پاسخ با هیچ‌یک از گزینه‌ها مطابقت ندارد.",
        });
      }
    } else if (q.q_type === "true_false") {
      if (typeof q.correct_payload.answer !== "boolean") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["correct_payload", "answer"],
          message: "در سؤال درست/غلط مقدار correct_payload.answer باید true یا false (boolean) باشد.",
        });
      }
    } else if (q.q_type === "fill_blank") {
      const ans = String(q.correct_payload.answer ?? "").trim();
      const accepted = q.correct_payload.accepted_answers;
      const hasAccepted = Array.isArray(accepted) && accepted.length > 0;
      if (!ans && !hasAccepted) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["correct_payload"],
          message: "در سؤال جای‌خالی باید answer یا accepted_answers غیرخالی باشد.",
        });
      }
    } else if (q.q_type === "descriptive") {
      const modelAns = String(
        q.correct_payload.model_answer ?? q.correct_payload.answer ?? ""
      ).trim();
      if (!modelAns) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["correct_payload"],
          message: "در سؤال تشریحی باید model_answer یا answer مشخص شود.",
        });
      }
    }
  });

const FlashcardImportSchema = z
  .object({
    front_text: z.string().trim().min(1).max(2000),
    front_asset_path: z.string().trim().max(300).optional().nullable(),
    back_text: z.string().trim().min(1).max(4000),
    back_asset_path: z.string().trim().max(300).optional().nullable(),
    is_bidirectional: z.boolean().default(false),
    source_ref: SourceRefSchema,
    is_uncertain: z.boolean().default(false),
  })
  .strict();

const ExamNightImportSchema = z
  .object({
    kind: z.enum(["summary", "key_point", "important_q", "common_mistake"]),
    content_md: z.string().trim().min(3).max(10000),
    source_ref: SourceRefSchema,
    is_uncertain: z.boolean().default(false),
  })
  .strict();

export const BulkImportBatchSchema = z
  .object({
    version: z.literal("1.0").default("1.0"),
    idempotency_key: z.string().trim().min(4).max(128).optional(),
    source_document_name: z.string().trim().min(2).max(200),
    sections: z.array(StudySectionImportSchema).max(50).default([]),
    questions: z.array(QuestionImportSchema).max(150).default([]),
    flashcards: z.array(FlashcardImportSchema).max(150).default([]),
    exam_night_items: z.array(ExamNightImportSchema).max(100).default([]),
  })
  .strict();

export type BulkImportBatch = z.infer<typeof BulkImportBatchSchema>;
