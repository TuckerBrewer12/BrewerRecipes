-- Who may change what. An admin may change any recipe; everyone else only the ones they added.
-- Kept in the save itself, so no page or later code can forget to check.
create or replace function save_recipe_if_unchanged(p_draft jsonb, p_member uuid, p_id uuid, p_opened_at timestamptz)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_updated  timestamptz;
  v_uploader uuid;
begin
  select updated_at, uploader_id into v_updated, v_uploader from recipes where id = p_id and deleted_at is null for update;
  if not found then raise exception 'recipe not found'; end if;
  if not exists (select 1 from members where id = p_member and removed_at is null and (is_admin or id = v_uploader)) then
    raise exception 'not allowed';
  end if;
  if v_updated is distinct from p_opened_at then return null; end if;
  return save_recipe(p_draft, p_member, p_id);
end $$;

-- The admin page says who deleted a recipe.
alter table recipes add column deleted_by uuid references members (id);

-- Adds someone to the family list, or brings back a removed member who had this number, with their recipes and posts.
-- Nobody becomes an admin this way, even if they were one before.
-- Returns {"takenBy": name} when the number is already on the list.
create function add_member(p_name text, p_phone text) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_id   uuid;
  v_name text := btrim(p_name);
begin
  insert into members (name, phone) values (v_name, p_phone)
  on conflict (phone) do update set name = excluded.name, is_admin = false, removed_at = null
    where members.removed_at is not null
  returning id into v_id;
  if v_id is null then
    return jsonb_build_object('takenBy', (select name from members where phone = p_phone));
  end if;

  -- Recipes name the person they came from. Tie that name to the new member, unless it is already someone else.
  if not exists (select 1 from people where member_id = v_id) then
    insert into people (name, member_id) values (v_name, v_id)
    on conflict (lower(name)) do update set member_id = excluded.member_id where people.member_id is null;
  end if;
  return jsonb_build_object('id', v_id);
end $$;

revoke execute on function add_member(text, text) from public, anon, authenticated;
grant execute on function add_member(text, text) to service_role;
