-- Brands and side notes, all-or-nothing saves with history, and forgiving search.

create extension if not exists fuzzystrmatch;

alter table recipes     add column notes text;
alter table ingredients add column brand text;

-- Every save keeps a full copy, so a bad edit can always be undone.
create table recipe_versions (
  id         uuid primary key default gen_random_uuid(),
  recipe_id  uuid not null references recipes (id) on delete cascade,
  saved_by   uuid references members (id),
  draft      jsonb not null,
  saved_at   timestamptz not null default now()
);
create index recipe_versions_recipe_idx on recipe_versions (recipe_id, saved_at desc);
alter table recipe_versions enable row level security;

-- Writes a whole recipe in one transaction. If any part fails, nothing changes.
-- p_draft is the app's RecipeDraft plus "searchText" and a numeric "amount" on each ingredient.
create function save_recipe(p_draft jsonb, p_member uuid, p_id uuid default null, p_based_on uuid default null)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_id     uuid := p_id;
  v_owner  uuid;
  v_name   text := btrim(coalesce(p_draft->>'ownerName', ''));
  v_ids    jsonb := '{}';   -- draft key -> new row id
  v_seen   jsonb := '{}';   -- step keys written so far
  v_row    uuid;
  v_item   jsonb;
  v_pos    int;
  v_use    text;
  v_next   int;
begin
  if v_name <> '' then
    insert into people (name) values (v_name) on conflict (lower(name)) do nothing;
    select id into v_owner from people where lower(name) = lower(v_name);
  end if;

  if v_id is null then
    insert into recipes (title, uploader_id, based_on_recipe_id)
    values (btrim(p_draft->>'title'), p_member, p_based_on)
    returning id into v_id;
  else
    perform 1 from recipes where id = v_id and deleted_at is null for update;
    if not found then raise exception 'recipe not found'; end if;
  end if;

  update recipes set
    title           = btrim(p_draft->>'title'),
    owner_person_id = v_owner,
    last_edited_by  = case when p_id is null then last_edited_by else p_member end,
    category        = p_draft->>'category',
    tags            = array(select btrim(t) from jsonb_array_elements_text(p_draft->'tags') t where btrim(t) <> ''),
    makes           = nullif(btrim(p_draft->>'makes'), ''),
    prep_time       = nullif(btrim(p_draft->>'prepTime'), ''),
    cook_time       = nullif(btrim(p_draft->>'cookTime'), ''),
    source          = nullif(btrim(p_draft->>'source'), ''),
    notes           = nullif(btrim(p_draft->>'notes'), ''),
    search_text     = coalesce(p_draft->>'searchText', ''),
    updated_at      = now()
  where id = v_id;

  delete from steps where recipe_id = v_id;
  delete from ingredients where recipe_id = v_id;

  v_pos := 0;
  for v_item in select value from jsonb_array_elements(p_draft->'ingredients') with ordinality order by ordinality loop
    insert into ingredients (recipe_id, position, section, quantity, quantity_text, unit, name, brand, note, original_text, linked_recipe_id)
    values (
      v_id, v_pos,
      nullif(btrim(v_item->>'section'), ''),
      (v_item->>'amount')::numeric,
      nullif(btrim(v_item->>'quantity'), ''),
      nullif(btrim(v_item->>'unit'), ''),
      btrim(v_item->>'name'),
      nullif(btrim(v_item->>'brand'), ''),
      nullif(btrim(v_item->>'note'), ''),
      v_item->>'originalText',
      nullif(v_item->>'linkedRecipeId', '')::uuid
    ) returning id into v_row;
    v_ids := v_ids || jsonb_build_object(v_item->>'key', v_row);
    v_pos := v_pos + 1;
  end loop;

  v_pos := 0;
  for v_item in select value from jsonb_array_elements(p_draft->'steps') with ordinality order by ordinality loop
    insert into steps (recipe_id, position, section, text)
    values (v_id, v_pos, nullif(btrim(v_item->>'section'), ''), btrim(v_item->>'text'))
    returning id into v_row;
    for v_use in select distinct value from jsonb_array_elements_text(v_item->'uses') loop
      if v_seen ? v_use then
        insert into step_inputs (step_id, input_step_id) values (v_row, (v_seen->>v_use)::uuid);
      elsif v_ids ? v_use then
        insert into step_inputs (step_id, ingredient_id) values (v_row, (v_ids->>v_use)::uuid);
      end if;  -- anything else is a later or removed step: skip it
    end loop;
    v_seen := v_seen || jsonb_build_object(v_item->>'key', v_row);
    v_pos := v_pos + 1;
  end loop;

  select count(*) into v_next from recipe_images where recipe_id = v_id and kind = 'original';
  insert into recipe_images (recipe_id, path, kind, position, created_by)
  select v_id, p.path, 'original', v_next + p.n - 1, p_member
  from jsonb_array_elements_text(p_draft->'originalImagePaths') with ordinality as p(path, n)
  where not exists (select 1 from recipe_images i where i.recipe_id = v_id and i.path = p.path);

  insert into recipe_versions (recipe_id, saved_by, draft) values (v_id, p_member, p_draft);
  return v_id;
end $$;

-- Forgiving search. p_groups is one array per thing the person typed, each holding
-- the word first and then its synonyms: [["scallion","green onion"],["soup"]].
-- Exact words, other forms of a word and synonyms are tried first. Only when a word
-- finds nothing that way do we look for the start of a word or a misspelling, so
-- "cake" never drags in every recipe that says "bake".
-- Recipes matching more of the words come first, and title matches beat body matches.
create function search_recipes(p_groups jsonb)
returns table (id uuid, matched int, score real)
language sql stable
set search_path = public, extensions
as $$
  with terms as (
    select g.n, t.term, t.alt, plainto_tsquery('english', t.term) as query
    from jsonb_array_elements(p_groups) with ordinality as g(alts, n)
    cross join lateral jsonb_array_elements_text(g.alts) with ordinality as t(term, alt)
  ),
  exact as (
    select r.id, terms.n,
      max(case when to_tsvector('english', r.title) @@ terms.query then 1.0 else 0.6 end
          * case when terms.alt = 1 then 1.0 else 0.8 end)::real as score
    from recipes r
    join terms on r.search @@ terms.query
    where r.deleted_at is null
    group by r.id, terms.n
  ),
  missed as (
    select terms.n, lower(terms.term) as term, length(terms.term) as len
    from terms
    where terms.alt = 1 and length(terms.term) between 3 and 40
      and not exists (select 1 from exact where exact.n = terms.n)
  ),
  words as (
    select distinct r.id, w.word, w.in_title
    from recipes r
    cross join lateral (
      select unnest(regexp_split_to_array(lower(r.title), '[^[:alnum:]]+')) as word, true as in_title
      union all
      select unnest(regexp_split_to_array(lower(r.search_text), '[^[:alnum:]]+')), false
    ) w
    where r.deleted_at is null and length(w.word) between 3 and 40
      and exists (select 1 from missed)
  ),
  close as (
    select words.id, missed.n,
      max(case when words.in_title then 0.5 else 0.3 end)::real as score
    from missed
    join words on starts_with(words.word, missed.term)
      or (missed.len >= 4 and left(words.word, 1) = left(missed.term, 1)
          and levenshtein_less_equal(missed.term, words.word, case when missed.len >= 6 then 2 else 1 end)
              <= case when missed.len >= 6 then 2 else 1 end)
    group by words.id, missed.n
  ),
  hits as (select * from exact union all select * from close)
  select hits.id, count(*)::int, sum(hits.score)::real
  from hits
  group by hits.id
  having count(*) * 2 >= (select count(distinct n) from terms)
  order by 2 desc, 3 desc
$$;

-- Recipes saved before this migration only had ingredient names to search.
update recipes r set search_text = concat_ws(' ',
  (select name from people where id = r.owner_person_id),
  r.category,
  array_to_string(r.tags, ' '),
  (select string_agg(concat_ws(' ', i.name, i.note), ' ' order by i.position) from ingredients i where i.recipe_id = r.id),
  r.source,
  (select string_agg(s.text, ' ' order by s.position) from steps s where s.recipe_id = r.id)
);

-- Only the server may call these.
revoke execute on function save_recipe(jsonb, uuid, uuid, uuid) from public;
revoke execute on function search_recipes(jsonb) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function save_recipe(jsonb, uuid, uuid, uuid) to service_role;
    grant execute on function search_recipes(jsonb) to service_role;
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on function save_recipe(jsonb, uuid, uuid, uuid) from anon, authenticated;
    revoke execute on function search_recipes(jsonb) from anon, authenticated;
  end if;
end $$;
