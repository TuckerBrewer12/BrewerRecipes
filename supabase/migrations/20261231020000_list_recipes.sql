-- One page of the recipe list in one request: search, filters, sorting, times made and the photo to show.
-- p_groups is what search_recipes takes, or null for no search.
-- total is how many recipes match in all, for "12 of 300".
create function list_recipes(
  p_groups   jsonb default null,
  p_category text  default null,
  p_owner    uuid  default null,
  p_uploader uuid  default null,
  p_sort     text  default null, -- 'recent', 'title', 'most-made'. Null is best match for a search, newest otherwise.
  p_limit    int   default 60,
  p_offset   int   default 0
)
returns table (
  id uuid, title text, category text, created_at timestamptz,
  owner_id uuid, owner_name text, uploader_id uuid, uploader_name text,
  times_made int, photo_path text, total int
)
language sql stable
set search_path = public, extensions
set jit = off
as $$
  with found as (
    select * from search_recipes(p_groups) where p_groups is not null
  ),
  page as (
    select r.id, r.title, r.category, r.created_at, r.owner_person_id, r.uploader_id,
      count(*) over ()::int as total,
      row_number() over (order by
        case when p_sort = 'title' then lower(r.title) end,
        case when p_sort = 'most-made' then (select count(*) from cook_logs c where c.recipe_id = r.id) end desc,
        case when p_sort is null then f.matched end desc nulls last,
        case when p_sort is null then f.score end desc nulls last,
        r.created_at desc, r.id
      ) as n
    from recipes r
    left join found f on f.id = r.id
    where r.deleted_at is null
      and (p_groups is null or f.id is not null)
      and (p_category is null or r.category = p_category)
      and (p_owner is null or r.owner_person_id = p_owner)
      and (p_uploader is null or r.uploader_id = p_uploader)
    order by n
    limit p_limit offset p_offset
  )
  select page.id, page.title, page.category, page.created_at,
    o.id, o.name, u.id, u.name,
    (select count(*)::int from cook_logs c where c.recipe_id = page.id),
    -- A photo of the finished dish beats a shared meal, which beats the scanned card.
    coalesce(
      (select i.path from recipe_images i where i.recipe_id = page.id and i.kind = 'photo'
        order by i.created_at desc, i.position limit 1),
      (select pp.path from post_recipes pr join posts p on p.id = pr.post_id join post_photos pp on pp.post_id = p.id
        where pr.recipe_id = page.id and p.deleted_at is null
        order by p.created_at desc, pp.position limit 1),
      (select i.path from recipe_images i where i.recipe_id = page.id and i.kind = 'original'
        order by i.created_at desc, i.position limit 1)
    ),
    page.total
  from page
  left join people o on o.id = page.owner_person_id
  join members u on u.id = page.uploader_id
  order by page.n
$$;

-- Postgres spent longer compiling these searches than running them.
alter function search_recipes(jsonb) set jit = off;

-- Only the server may call this.
revoke execute on function list_recipes(jsonb, text, uuid, uuid, text, int, int) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function list_recipes(jsonb, text, uuid, uuid, text, int, int) to service_role;
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on function list_recipes(jsonb, text, uuid, uuid, text, int, int) from anon, authenticated;
  end if;
end $$;
