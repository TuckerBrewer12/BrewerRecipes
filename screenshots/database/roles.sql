-- What Supabase has before the first migration runs.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
grant usage on schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant all on functions to service_role;

create schema extensions;
create schema storage;
create table storage.buckets (id text primary key, name text not null, public boolean not null default false);
