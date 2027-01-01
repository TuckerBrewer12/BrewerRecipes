-- Shares a meal, or saves changes to one, completely or not at all.
-- The id of a new post comes from the page, so sending it twice after a lost connection makes one post.
-- p_cooked_on adds each recipe to the cook log, unless this member already logged it that day. Null leaves the log alone.
-- Returns false when there is no such post, or it isn't this member's.
create function save_post(
  p_id        uuid,
  p_member    uuid,
  p_new       boolean,
  p_caption   text,
  p_photos    text[],
  p_recipes   uuid[],
  p_cooked_on date default null
)
returns boolean
language plpgsql
set search_path = public
as $$
begin
  if coalesce(cardinality(p_photos), 0) = 0 then raise exception 'a post needs a photo'; end if;

  if p_new then
    insert into posts (id, author_id, caption) values (p_id, p_member, p_caption) on conflict (id) do nothing;
    if not found then
      return exists (select 1 from posts where id = p_id and author_id = p_member);
    end if;
  else
    update posts set caption = p_caption, edited_at = now()
      where id = p_id and author_id = p_member and deleted_at is null;
    if not found then return false; end if;
    delete from post_photos where post_id = p_id;
    -- A deleted recipe isn't on the form. Its link stays, in case an admin brings it back.
    delete from post_recipes pr using recipes r
      where pr.post_id = p_id and r.id = pr.recipe_id and r.deleted_at is null and pr.recipe_id <> all (p_recipes);
  end if;

  insert into post_photos (post_id, path, position)
    select p_id, path, n - 1 from unnest(p_photos) with ordinality as photo (path, n);
  insert into post_recipes (post_id, recipe_id)
    select p_id, id from recipes where id = any (p_recipes) and deleted_at is null
    on conflict do nothing;
  if p_cooked_on is not null then
    insert into cook_logs (recipe_id, member_id, post_id, cooked_on)
      select recipe_id, p_member, p_id, p_cooked_on from post_recipes pr where post_id = p_id
        and not exists (select 1 from cook_logs c where c.recipe_id = pr.recipe_id and c.member_id = p_member and c.cooked_on = p_cooked_on);
  end if;
  return true;
end $$;

-- Only the server may call this.
revoke execute on function save_post(uuid, uuid, boolean, text, text[], uuid[], date) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function save_post(uuid, uuid, boolean, text, text[], uuid[], date) to service_role;
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on function save_post(uuid, uuid, boolean, text, text[], uuid[], date) from anon, authenticated;
  end if;
end $$;
