# Family Recipes

A private recipe site for the Brewer family: photograph a stack of handwritten cards and get real recipes, with ingredients, brands, ordered steps, side notes and photos, all easy to search.

Working on this repo? Read [context.md](context.md) for the rules and decisions, and [task.md](task.md) for what is next.

Next.js 16 (App Router) · TypeScript · Tailwind v4 + shadcn/ui · Supabase (Postgres + Storage) · Vercel AI SDK.

## How it works

- **Login** is a phone-number allowlist (US and international numbers) with no password and no SMS code. `/login` checks the number against `members` and sets a signed, httpOnly cookie that lasts a year. Removing someone on the admin page signs them out on their next request.
- **Data access** happens only on the server, through the Supabase service role key. The browser never talks to Supabase. RLS is on for every table with no policies, so the public anon key can't read anything.
- **Photos** (finished dishes and original recipe scans) live in a private `photos` bucket and are shown through short-lived signed URLs. The browser shrinks them to about 2000px before uploading.
- **Scanning** (`/recipes/scan`) takes any number of photos, one recipe each, and reads four at a time. Two different Claude models read every photo separately (`src/lib/ai.ts`), then plain code compares them (`src/lib/recipe/crosscheck.ts`). Any disagreement is marked "Check" for a person.
- **Saving** goes through the `save_recipe` database function, so a recipe is saved completely or not at all. Every save is also kept in `recipe_versions`.
- **Search** covers titles, ingredients, brands, notes, steps, tags and people. It knows kitchen synonyms (`src/lib/recipe/search.ts`), forgives misspellings (`search_recipes` in the database), and asks Claude for other words only when nothing matches.
- **The recipe list** (`/recipes`) shows small copies of the photos (`/api/small-photo`), which a phone downloads once and keeps. A recipe page opens the original handwritten card full size, with zoom.
- **Cook mode** (`/cook/[id]`) shows one big step at a time with just the ingredients it needs, offers a timer for any time in the step, and keeps the screen on.
- **Read aloud** records in the browser, transcribes with OpenAI, then runs the same parser.

## Setup

1. **Supabase.** Create a project, then apply the schema with either the CLI:
   ```sh
   pnpm exec supabase link --project-ref <ref>
   pnpm exec supabase db push
   ```
   or by pasting each file in `supabase/migrations` into the SQL editor, oldest first.
2. **Add yourself.** Edit the phone number in `supabase/seed.sql` and run it in the SQL editor. It creates you as an admin and adds one sample recipe (the espresso brownies).
3. **Environment.** `cp .env.example .env.local` and fill it in.
4. **Run it.**
   ```sh
   pnpm install
   pnpm dev
   ```
5. **Deploy.** Import the repo in Vercel and add the same environment variables. Scanning can take 15–30 seconds, so the scan and voice routes allow up to 60 seconds.

Add family members from **Admin** (avatar menu → Admin).

## Scripts

| | |
| --- | --- |
| `pnpm dev` | Dev server |
| `pnpm build` | Production build |
| `pnpm test` | Unit tests (amounts, scaling, grid layout, search words, two-reader check, phone numbers, step timers) |
| `pnpm eval:scan` | Reads the test cards and compares them with the truth. Passes only at 100%. Needs `ANTHROPIC_API_KEY` |
| `pnpm eval:cards` | Redraws the test cards from `eval/truth.json` (uses Chrome, or set `CHROMIUM_PATH`) |
| `pnpm typecheck` | Route types + `tsc` |
| `pnpm lint` | ESLint |

## Layout

```
src/
  app/
    login/                 phone login
    (app)/                 everything behind login
      recipes/             library, recipe page, new, scan, edit
      admin/               members, large text, deleted recipes
    cook/[id]/             cook mode, full screen without the header
    actions/               server actions
    api/                   scan, voice, dish photo
  components/ui/           shadcn/ui components
  lib/
    recipe/                draft schema, quantity math, grid layout (+ tests)
    ai.ts                  model choice and the parsing prompt
    queries.ts             all reads
    auth.ts, session.ts    cookie session
  proxy.ts                 redirects signed-out visitors to /login
eval/                      test cards, the truth, and the scorer
supabase/
  migrations/              schema
  seed.sql                 first admin + sample recipe
```

## Design

The design is Tucker's "Butter v2" boards. White page, navy `#172A4D` for main buttons, butter `#F2C14E` for "I made this" and nothing else. Fraunces for recipe titles and the site name, Geist for the rest. Text is 18px and never under 15px. Large-text mode sets `html[data-text="large"]`, which makes everything a third bigger. Colours, sizes and corners are in `src/app/globals.css`; messages use `src/components/ui/alert.tsx`. Cook mode is not on Tucker's boards, so it is built from the same theme.
