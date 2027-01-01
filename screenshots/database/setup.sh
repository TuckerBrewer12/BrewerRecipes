#!/bin/sh
# Postgres runs this once, when the empty database first starts.
set -eu
sql() { psql -U postgres -v ON_ERROR_STOP=1 -qAt "$@"; }
sql -f /database/roles.sql
for file in /migrations/*.sql; do sql -1 -f "$file"; done
sql -f /database/made-up-family.sql
