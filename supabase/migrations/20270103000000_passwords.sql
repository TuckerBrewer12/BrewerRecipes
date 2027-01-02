-- A password for the members who want one. Everyone else still signs in with just their number.
-- Kept apart from members, so reading the family list can never include one. Only the salted bcrypt hash is stored.
create table member_passwords (
  member_id  uuid primary key references members (id) on delete cascade,
  hash       text not null,
  set_at     timestamptz not null default now()
);
alter table member_passwords enable row level security;
revoke all on member_passwords from public, anon, authenticated;
grant select, insert, update, delete on member_passwords to service_role;

-- Sets or replaces a member's password. null takes it off.
create function set_password(p_member uuid, p_password text) returns void
language plpgsql
set search_path = public, extensions
as $$
begin
  if p_password is null then
    delete from member_passwords where member_id = p_member;
    return;
  end if;
  -- bcrypt ignores everything after 72 bytes.
  if char_length(p_password) < 8 or octet_length(p_password) > 72 then
    raise exception 'a password needs 8 to 72 characters';
  end if;
  insert into member_passwords (member_id, hash) values (p_member, crypt(p_password, gen_salt('bf', 11)))
  on conflict (member_id) do update set hash = excluded.hash, set_at = now();
end $$;

-- The same as before, and a member with a password must also give it. p_number is then the number and the password
-- together, scrambled, so wrong passwords and wrong numbers share the limit of 10 in 15 minutes.
drop function sign_in(text, text, text);
create function sign_in(p_phone text, p_visitor text, p_number text, p_password text default null) returns jsonb
language plpgsql
set search_path = public, extensions
as $$
declare
  found_member members;
  v_hash       text;
begin
  -- One at a time, so many tries at the same moment can't slip past the count.
  perform pg_advisory_xact_lock(hashtext('sign_in'));
  delete from sign_in_misses where tried_at < now() - interval '15 minutes';
  if (select count(*) from sign_in_misses where visitor = p_visitor) >= 10 then
    return jsonb_build_object('blocked', true);
  end if;

  select * into found_member from members where phone = p_phone and removed_at is null;
  if found_member.id is null then
    insert into sign_in_misses (visitor, number) values (p_visitor, p_number) on conflict do nothing;
    return jsonb_build_object('blocked', false);
  end if;

  select hash into v_hash from member_passwords where member_id = found_member.id;
  if v_hash is not null then
    -- Being asked for the password isn't a wrong try.
    if coalesce(p_password, '') = '' then
      return jsonb_build_object('blocked', false, 'password', 'needed');
    end if;
    if crypt(p_password, v_hash) <> v_hash then
      insert into sign_in_misses (visitor, number) values (p_visitor, p_number) on conflict do nothing;
      return jsonb_build_object('blocked', false, 'password', 'wrong');
    end if;
  end if;
  return jsonb_build_object('blocked', false, 'memberId', found_member.id, 'largeText', found_member.large_text);
end $$;

-- The same as before, and someone brought back starts without their old password, because the number may be someone else's now.
create or replace function add_member(p_name text, p_phone text) returns jsonb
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
  delete from member_passwords where member_id = v_id;

  -- Recipes name the person they came from. Tie that name to the new member, unless it is already someone else.
  if not exists (select 1 from people where member_id = v_id) then
    insert into people (name, member_id) values (v_name, v_id)
    on conflict (lower(name)) do update set member_id = excluded.member_id where people.member_id is null;
  end if;
  return jsonb_build_object('id', v_id);
end $$;

revoke execute on function set_password(uuid, text), sign_in(text, text, text, text) from public, anon, authenticated;
grant execute on function set_password(uuid, text), sign_in(text, text, text, text) to service_role;
