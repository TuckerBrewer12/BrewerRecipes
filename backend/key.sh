#!/usr/bin/env bash
# ./key.sh add <name>     prints a new key for one person. It is shown once: only its hash is kept.
# ./key.sh remove <name>  turns that key off at once
# ./key.sh list           names the keys
set -euo pipefail
cd "$(dirname "$0")"
[ $# -ge 2 ] && [[ ! $2 =~ ^[a-z0-9-]+$ ]] && { echo "Use a name of a-z, 0-9 and -" >&2; exit 1; }
file="keys/${2:-}.sha256"
case "${1:-}:$#" in
  add:2)
    [ ! -e "$file" ] || { echo "$2 already has a key. Remove it first." >&2; exit 1; }
    key="brewer_$(openssl rand -hex 32)"
    printf %s "$key" | openssl dgst -sha256 -r | cut -d' ' -f1 > "$file"
    chmod 644 "$file" # the gateway reads it as another user
    echo "$key" ;;
  remove:2) rm "$file" ;;
  list:1) ls keys | sed 's/\.sha256$//' ;;
  *) sed -n '2,4s/^# //p' "$0" >&2; exit 1 ;;
esac
