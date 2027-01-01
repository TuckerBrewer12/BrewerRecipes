#!/usr/bin/env bash
# ./backup.sh                 saves the database and photos to backups/<time>.tar.gz and keeps the newest 14
# ./backup.sh restore <file>  replaces everything in this backend with that backup (on a new machine, run ./up.sh first)
# Copy backups off this machine. One that only lives here is lost with it.
set -euo pipefail
from=$PWD
cd "$(dirname "$0")"
umask 077
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

if [ "${1:-}" = restore ]; then
  file=${2:?Say which backup file}
  # As typed from where you are, or as a backup printed it.
  for try in "$from/$file" "../$file"; do [ "${file:0:1}" != / ] && [ -f "$try" ] && file=$try && break; done
  tar xzf "$file" -C "$work"
  docker compose stop api rest
  trap 'rm -rf "$work"; docker compose up -d' EXIT # whatever happens, the app gets its backend back
  # Unpacked beside the live photos first, so a bad backup never costs the ones we have.
  docker compose run --rm --no-deps -T --user root api sh -ec 'cd /home/node/photos; rm -rf .restoring; mkdir .restoring; tar xf - -C .restoring' < "$work/photos.tar"
  docker compose exec -T db dropdb -U postgres --force --if-exists restoring
  docker compose exec -T db createdb -U postgres -T template0 restoring
  docker compose exec -T db pg_restore -U postgres -d restoring --exit-on-error < "$work/db.dump"
  docker compose exec -T db psql -U postgres -d template1 -v ON_ERROR_STOP=1 -q \
    -c 'drop database postgres with (force)' -c 'alter database restoring rename to postgres'
  docker compose run --rm --no-deps -T --user root api sh -ec 'cd /home/node/photos; find . -mindepth 1 -maxdepth 1 ! -name .restoring -exec rm -rf {} +; find .restoring -mindepth 1 -maxdepth 1 -exec mv {} . \;; rmdir .restoring'
  ./up.sh
  exit
fi

mkdir -p backups
docker compose exec -T db pg_dump -U postgres -Fc postgres > "$work/db.dump"
docker compose run --rm --no-deps -T api tar cf - --exclude=./.restoring -C /home/node/photos . > "$work/photos.tar"
file="backups/$(date -u +%Y%m%dT%H%M%SZ).tar.gz"
tar czf "$file.part" -C "$work" db.dump photos.tar && mv "$file.part" "$file"
ls -1t backups/*.tar.gz | tail -n +15 | xargs -r rm --
echo "backend/$file"
