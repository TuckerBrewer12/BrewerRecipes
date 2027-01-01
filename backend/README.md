# Our own backend

What the app used Supabase for, on one machine with Docker. It is laid out like [InsForge](https://github.com/InsForge/InsForge) (Postgres, PostgREST, a gateway), with only the parts this app needs and none of InsForge's code.

It answers the same web addresses as Supabase, so the app keeps its code. Set `SUPABASE_URL` to this backend's address and `SUPABASE_SERVICE_ROLE_KEY` to `SERVICE_KEY` from `backend/.env`.

- `./up.sh` starts it. Run it again after a `git pull`: it applies new files from `supabase/migrations`.
- `./key.sh add <name>` prints a new key for one person, and `./key.sh remove <name>` turns it off at once. Nobody else's key changes. Each key has full access.
- `./secret.sh <NAME>` stores a key for another service, such as `ANTHROPIC_API_KEY`. It uses the address and key in `.env.local`, so it works from anyone's computer. Anyone with a key can set one, but only the app's key can read it back.
- `node backend/deploy.mjs <branch>` puts a pushed branch of this repo online as a preview, and prints its link. It uses the address and key in `.env.local`, so nobody needs a login to the Vercel account. `--list` shows the last 10.
- `./backup.sh` saves the database and photos to one file in `backups/`. Copy that file to another machine. It leaves out people's keys and the secrets, so after a restore on a new machine make both again.
- `./backup.sh restore <file>` puts one back.
- `URL=<address> KEY=<key> node backend/check.mjs` tests it end to end. Run it from a folder with `@supabase/supabase-js` installed, on a test database: it adds and removes a member, a recipe and a photo.
- `GET /health` says whether it is up.

Run one copy per machine. A second checkout would share the same data and make its own keys.

A new database has no members. Put a real number in `supabase/seed.sql`, without committing it, or add a row to `members`.

Deploying needs a Vercel token, stored once with `./secret.sh VERCEL_TOKEN` and the app's main key. Make one that is limited to the one project, in Vercel's account settings under Tokens. The backend never gives it out, and makes previews only. A deployed branch runs with the project's Preview settings, which include the app's main key, so give keys only to people you trust with everything here.

It listens on `127.0.0.1:7130` unless `BIND` and `PORT` say otherwise. A key gives full access, so only an app's server may hold one, and anything beyond this machine must go through HTTPS.

On Hornet: set `BIND=0.0.0.0` in `backend/.env`, and start Docker yourself when the machine boots. Its public addresses drop the `Authorization` header, so callers must send the key as `apikey` too. `supabase-js` sends both.
