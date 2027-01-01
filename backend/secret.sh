#!/usr/bin/env bash
# ./secret.sh ANTHROPIC_API_KEY   asks for the value, without showing it, and stores it in the backend
# The backend's address and your key come from .env.local in the repo.
set -euo pipefail
cd "$(dirname "$0")/.."
name=${1:?Give a name, such as ANTHROPIC_API_KEY}
get() { sed -n "s/^$1=//p" .env.local | tail -1 | tr -d "\"'\r"; }
url=$(get SUPABASE_URL) key=$(get SUPABASE_SERVICE_ROLE_KEY)
[ -n "$url" ] && [ -n "$key" ] || { echo "Put SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first." >&2; exit 1; }
IFS= read -rsp "Paste $name, then press Enter (it stays hidden): " value; echo
# Passed through pipes, so neither key shows up in the process list or shell history.
printf %s "$value" | curl -fsS -X PUT --data-binary @- -H @<(printf 'apikey: %s\n' "$key") "${url%/}/secrets/$name" >/dev/null
echo "Saved $name in the backend."
