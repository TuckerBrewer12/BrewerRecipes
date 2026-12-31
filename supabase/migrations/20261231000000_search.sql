-- Forgiving search. save_recipe, brands, notes and versions are in the two files before this one.

create extension if not exists fuzzystrmatch;

-- p_groups is one array per thing the person typed, each holding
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

-- Recipes saved before this migration get the same words buildSearchText (src/lib/recipe/search.ts) would give them.
update recipes r set search_text = concat_ws(' ',
  (select name from people where id = r.owner_person_id),
  r.category,
  array_to_string(r.tags, ' '),
  (select string_agg(concat_ws(' ', i.brand, i.name, i.note), ' ' order by i.position) from ingredients i where i.recipe_id = r.id),
  r.source,
  r.notes,
  (select string_agg(s.text, ' ' order by s.position) from steps s where s.recipe_id = r.id)
);

-- Only the server may call these.
revoke execute on function search_recipes(jsonb) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
        grant execute on function search_recipes(jsonb) to service_role;
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
        revoke execute on function search_recipes(jsonb) from anon, authenticated;
  end if;
end $$;
