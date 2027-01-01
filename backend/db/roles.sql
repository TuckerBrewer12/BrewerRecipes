-- What the migrations expect to find. Safe to run again.
set client_min_messages = warning;
do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated', 'service_role', 'authenticator'] loop
    if not exists (select 1 from pg_roles where rolname = r) then
      execute format('create role %I nologin', r);
    end if;
  end loop;
end $$;
alter role service_role bypassrls;
-- PostgREST signs in as this one. It can do nothing itself except become one of the others.
\getenv password POSTGRES_PASSWORD
alter role authenticator login noinherit password :'password';
grant anon, authenticated, service_role to authenticator;
grant usage on schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant all on functions to service_role;

create schema if not exists extensions;

create schema if not exists backend;
create table if not exists backend.migrations (name text primary key, applied_at timestamptz not null default now());

-- The first migration adds its photo bucket here. The files themselves are on the photos volume.
create schema if not exists storage;
create table if not exists storage.buckets (id text primary key, name text not null, public boolean not null default false);
