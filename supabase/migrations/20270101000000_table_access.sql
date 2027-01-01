-- New Supabase projects no longer give the server access to tables by default.
-- The second statement covers tables added by later migrations.
grant select, insert, update, delete on all tables in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
