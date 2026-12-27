-- =============================================================================
-- SwitchReady Migration 0002: User-Added & AI-Imported Questions RPC
-- Allows authenticated users to safely add questions (manual or AI-imported)
-- with MCQ options & protected answer keys in one atomic transaction.
-- Curated global questions (created_by IS NULL) remain immutable to users.
-- =============================================================================

alter table public.questions
  add column if not exists created_by uuid references auth.users (id) on delete set null;

create index if not exists idx_questions_created_by on public.questions (created_by);

-- Atomic SECURITY DEFINER RPC: inserts question + options + protected answer key
create or replace function public.create_user_question(
  p_technology_id uuid,
  p_topic_id uuid default null,
  p_title text default '',
  p_description text default '',
  p_difficulty text default 'medium',
  p_question_type text default 'conceptual',
  p_interview_category text default 'technical',
  p_code_example text default null,
  p_code_language text default null,
  p_follow_up_questions text[] default '{}',
  p_expected_answer text default '',
  p_detailed_explanation text default '',
  p_common_mistakes text[] default '{}',
  p_options jsonb default '[]'::jsonb, -- [{label:"A", text:"...", is_correct:boolean}]
  p_source_slug text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_qid uuid;
  v_slug text;
  v_base_slug text;
  v_opt jsonb;
  v_opt_id uuid;
  v_correct_ids uuid[] := '{}'::uuid[];
  v_idx int := 0;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if coalesce(trim(p_title), '') = '' then
    raise exception 'Question title is required';
  end if;

  if coalesce(trim(p_description), '') = '' then
    raise exception 'Question description is required';
  end if;

  if p_difficulty not in ('easy', 'medium', 'hard') then
    raise exception 'Invalid difficulty';
  end if;

  if p_question_type not in ('mcq', 'conceptual', 'coding', 'scenario', 'debugging', 'system_design', 'behavioural') then
    raise exception 'Invalid question_type';
  end if;

  if p_interview_category not in ('core', 'technical', 'architecture', 'problem_solving', 'production', 'behavioural', 'hr') then
    p_interview_category := 'technical';
  end if;

  v_base_slug := coalesce(
    nullif(trim(p_source_slug), ''),
    regexp_replace(lower(trim(p_title)), '[^a-z0-9]+', '-', 'g')
  );
  v_base_slug := trim(both '-' from left(v_base_slug, 60));
  if v_base_slug = '' then
    v_base_slug := 'question';
  end if;
  v_slug := v_base_slug || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);

  insert into public.questions (
    slug, technology_id, topic_id, title, description, difficulty,
    question_type, interview_category, code_example, code_language,
    follow_up_questions, is_published, created_by
  ) values (
    v_slug,
    p_technology_id,
    p_topic_id,
    trim(p_title),
    trim(p_description),
    p_difficulty,
    p_question_type,
    p_interview_category,
    nullif(trim(coalesce(p_code_example, '')), ''),
    nullif(trim(coalesce(p_code_language, '')), ''),
    coalesce(p_follow_up_questions, '{}'::text[]),
    true,
    v_user_id
  )
  returning id into v_qid;

  -- Insert MCQ options if provided
  if jsonb_typeof(p_options) = 'array' then
    for v_opt in select * from jsonb_array_elements(p_options) loop
      v_idx := v_idx + 1;
      if coalesce(trim(v_opt ->> 'text'), '') <> '' then
        insert into public.question_options (question_id, option_label, option_text, sort_order)
        values (
          v_qid,
          coalesce(nullif(trim(v_opt ->> 'label'), ''), chr(64 + v_idx)),
          trim(v_opt ->> 'text'),
          v_idx
        )
        returning id into v_opt_id;

        if coalesce((v_opt ->> 'is_correct')::boolean, false) then
          v_correct_ids := array_append(v_correct_ids, v_opt_id);
        end if;
      end if;
    end loop;
  end if;

  -- Insert protected answer key (only readable via SECURITY DEFINER RPCs)
  insert into public.question_answer_keys (
    question_id, correct_option_ids, expected_answer, detailed_explanation, common_mistakes
  ) values (
    v_qid,
    v_correct_ids,
    coalesce(nullif(trim(p_expected_answer), ''), 'Refer to your personal answer notes.'),
    coalesce(nullif(trim(p_detailed_explanation), ''), coalesce(nullif(trim(p_expected_answer), ''), 'Added by user.')),
    coalesce(p_common_mistakes, '{}'::text[])
  );

  return v_qid;
end;
$$;

grant execute on function public.create_user_question(
  uuid, uuid, text, text, text, text, text, text, text, text[], text, text, text[], jsonb, text
) to authenticated;

-- Allow users to delete ONLY their own created questions (never global curated ones)
drop policy if exists "questions_delete_own" on public.questions;
create policy "questions_delete_own" on public.questions
  for delete to authenticated
  using (created_by = auth.uid());
