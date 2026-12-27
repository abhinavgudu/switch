-- =============================================================================
-- SwitchReady Migration 0003: Fix Mis-tagged User-Added JavaScript Questions
-- Safe & non-destructive:
--   * ONLY updates rows where created_by IS NOT NULL (user/AI-added questions).
--   * NEVER touches curated global Java questions (created_by IS NULL).
-- =============================================================================

-- 1. Preview first (optional check in SQL Editor):
-- select q.id, q.title, t.name as current_tech, q.code_language
-- from public.questions q
-- join public.technologies t on t.id = q.technology_id
-- where q.created_by is not null and t.slug = 'java';

-- 2. Re-label user-added questions mistakenly tagged as 'java' -> 'javascript'
update public.questions q
set
  technology_id = (select id from public.technologies where slug = 'javascript'),
  code_language = case
    when q.code_language = 'java' then 'javascript'
    else q.code_language
  end
where q.created_by is not null
  and q.technology_id = (select id from public.technologies where slug = 'java');

-- 3. Verify counts by technology after running:
select
  t.name as technology,
  count(*) filter (where q.created_by is null) as curated_count,
  count(*) filter (where q.created_by is not null) as user_added_count,
  count(*) as total
from public.questions q
join public.technologies t on t.id = q.technology_id
group by t.name
order by total desc;
