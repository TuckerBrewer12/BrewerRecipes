-- Two people can have the same recipe open. The second save used to replace the first without a word.
-- This saves only if the recipe is still the one that was opened, and returns null if it is not.
create function save_recipe_if_unchanged(p_draft jsonb, p_member uuid, p_id uuid, p_opened_at timestamptz)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_updated timestamptz;
begin
  select updated_at into v_updated from recipes where id = p_id and deleted_at is null for update;
  if not found then raise exception 'recipe not found'; end if;
  if v_updated is distinct from p_opened_at then return null; end if;
  return save_recipe(p_draft, p_member, p_id);
end $$;

-- Only the server may call this.
revoke execute on function save_recipe_if_unchanged(jsonb, uuid, uuid, timestamptz) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function save_recipe_if_unchanged(jsonb, uuid, uuid, timestamptz) to service_role;
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on function save_recipe_if_unchanged(jsonb, uuid, uuid, timestamptz) from anon, authenticated;
  end if;
end $$;
