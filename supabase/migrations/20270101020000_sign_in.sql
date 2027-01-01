-- Numbers that weren't on the family list, kept for 15 minutes to slow down guessing.
-- Both columns are scrambled by the app, so no address or phone number is stored here.
create table sign_in_misses (
  visitor   text not null,
  number    text not null,
  tried_at  timestamptz not null default now(),
  primary key (visitor, number)
);
alter table sign_in_misses enable row level security;

-- After 10 different wrong numbers, a visitor waits until the oldest is 15 minutes old.
-- Trying the same wrong number again counts once.
create function sign_in(p_phone text, p_visitor text, p_number text) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  found_member members;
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
  return jsonb_build_object('blocked', false, 'memberId', found_member.id, 'largeText', found_member.large_text);
end $$;

revoke execute on function sign_in(text, text, text) from public, anon, authenticated;
grant execute on function sign_in(text, text, text) to service_role;
revoke all on sign_in_misses from public, anon, authenticated;
grant select, insert, delete on sign_in_misses to service_role;
