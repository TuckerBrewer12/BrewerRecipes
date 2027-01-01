# Our own backend

What the app used Supabase for, on one machine with Docker. It is laid out like [InsForge](https://github.com/InsForge/InsForge) (Postgres, PostgREST, a gateway), with only the parts this app needs and none of InsForge's code.

It answers the same web addresses as Supabase, so the app keeps its code. Set `SUPABASE_URL` to this backend's address and `SUPABASE_SERVICE_ROLE_KEY` to `SERVICE_KEY` from `backend/.env`.

- `./up.sh` starts it. Run it again after a `git pull`: it applies new files from `supabase/migrations`.
- `./backup.sh` saves the database and photos to one file in `backups/`. Copy that file to another machine.
- `./backup.sh restore <file>` puts one back.
- `GET /health` says whether it is up.

It listens on `127.0.0.1:7130` unless `BIND` and `PORT` say otherwise. The key gives full access, so only the app's server may hold it, and anything beyond this machine must go through HTTPS.
