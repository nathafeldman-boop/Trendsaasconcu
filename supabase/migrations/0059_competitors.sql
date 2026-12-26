-- Bibliothèque > Concurrents: the real competitors found on the web for the
-- member's idea ({ key: idea text, at, list, gap }). Same row-level security
-- as the rest of builder_progress.
alter table public.builder_progress
  add column if not exists competitors jsonb;
