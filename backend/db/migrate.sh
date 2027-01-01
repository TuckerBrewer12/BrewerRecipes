#!/bin/sh
# Runs inside the db container. Applies each file in /migrations once, oldest first.
set -eu
sql() { psql -U postgres -v ON_ERROR_STOP=1 -qAt "$@"; }
sql -f /backend/roles.sql
for file in /migrations/*.sql; do
  name=$(basename "$file")
  [ -n "$(sql -c "select 1 from backend.migrations where name = '$name'")" ] && continue
  echo "Applying $name"
  sql -1 -f "$file" -c "insert into backend.migrations (name) values ('$name')"
done
sql -c "notify pgrst, 'reload schema'"
