#!/usr/bin/env bash
# Starts the backend, or updates it: makes the secrets once, then applies any new migrations.
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  b64() { openssl base64 -A | tr '+/' '-_' | tr -d '='; }
  secret=$(openssl rand -hex 32)
  body="$(printf '{"alg":"HS256","typ":"JWT"}' | b64).$(printf '{"role":"service_role"}' | b64)"
  mac=$(printf %s "$body" | openssl dgst -sha256 -hmac "$secret" -binary | b64)
  (umask 077; printf 'DB_PASSWORD=%s\nJWT_SECRET=%s\nSERVICE_KEY=%s\n' "$(openssl rand -hex 24)" "$secret" "$body.$mac" > .env)
  echo "Made backend/.env. Keep it: the app needs SERVICE_KEY from it."
fi
mkdir -p keys && chmod 755 keys

docker compose up -d --wait db
docker compose exec -T db sh /backend/migrate.sh
# New volumes belong to root, and the gateway runs as "node".
docker compose run --rm --no-deps -T --user root api sh -c 'chown node:node /home/node/photos /home/node/secrets && chmod 700 /home/node/secrets'
docker compose up -d
for _ in $(seq 30); do
  docker compose exec -T api wget -qO- http://127.0.0.1:7130/health 2>/dev/null && echo && exit 0
  sleep 1
done
docker compose logs --tail 30
exit 1
