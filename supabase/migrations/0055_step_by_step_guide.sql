-- The step-by-step guide: the plan the AI made for the member's idea (once,
-- with the idea it belongs to) and the answers they changed. Same row-level
-- security as the rest of builder_progress.
alter table public.builder_progress
  add column if not exists guide_plan jsonb,
  add column if not exists guide_choices jsonb;
