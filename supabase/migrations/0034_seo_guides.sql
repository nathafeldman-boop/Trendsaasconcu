-- The "guides" family: question-shaped articles about launching a SaaS.
alter table public.seo_pages drop constraint if exists seo_pages_family_check;
alter table public.seo_pages add constraint seo_pages_family_check
  check (family in ('idees', 'application', 'argent', 'glossaire', 'alternatives', 'comparatifs', 'jeunes', 'guides'));
