import { z } from "zod";

const SourceRefSchema = z
  .string()
  .trim()
  .min(3, "محل منبع (source_ref) برای هر مورد الزامی است.");

const StudySectionImportSchema = z.object({
  section_type: z.string().trim().min(2),
  title: z.string().trim().min(2),
  content_md: z.string().trim().min(5),
  asset_path: z.string().trim().optional().nullable(),
  source_ref: SourceRefSchema,
  is_uncertain: z.boolean().default(false),
  uncertain_note: z.string().trim().optional().default(""),
  sort_order: z.number().int().min(0).optional().default(0),
});

const QuestionImportSchema = z.object({
  q_type: z.enum([
    "mcq",
    "descriptive",
    "image",
    "true_false",
    "fill_blank",
    "matching",
    "ordering",
    "image_hotspot",
  ]),
  prompt: z.string().trim().min(3),
  asset_path: z.string().trim().optional().nullable(),
  prompt_payload: z.record(z.unknown()).default({}),
  correct_payload: z.record(z.unknown()),
  explanation: z.string().trim().default(""),
  is_important: z.boolean().default(false),
  source_ref: SourceRefSchema,
  is_uncertain: z.boolean().default(false),
  uncertain_note: z.string().trim().optional().default(""),
});

const FlashcardImportSchema = z.object({
  front_text: z.string().trim().min(1),
  front_asset_path: z.string().trim().optional().nullable(),
  back_text: z.string().trim().min(1),
  back_asset_path: z.string().trim().optional().nullable(),
  is_bidirectional: z.boolean().default(false),
  source_ref: SourceRefSchema,
  is_uncertain: z.boolean().default(false),
});

const ExamNightImportSchema = z.object({
  kind: z.enum(["summary", "key_point", "important_q", "common_mistake"]),
  content_md: z.string().trim().min(3),
  source_ref: SourceRefSchema,
  is_uncertain: z.boolean().default(false),
});

export const BulkImportBatchSchema = z.object({
  version: z.literal("1.0").default("1.0"),
  source_document_name: z.string().trim().min(2),
  sections: z.array(StudySectionImportSchema).default([]),
  questions: z.array(QuestionImportSchema).default([]),
  flashcards: z.array(FlashcardImportSchema).default([]),
  exam_night_items: z.array(ExamNightImportSchema).default([]),
});

export type BulkImportBatch = z.infer<typeof BulkImportBatchSchema>;
