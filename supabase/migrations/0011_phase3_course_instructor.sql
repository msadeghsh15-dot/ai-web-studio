-- ============================================================
-- Migration 0011: Phase 3 — Add instructor_name to courses
-- Allows multiple professors to teach the same course title
-- with clear professor attribution in catalog rows and drawers.
-- ============================================================

ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS instructor_name text NOT NULL DEFAULT '';
