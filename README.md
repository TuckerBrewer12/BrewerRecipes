# Family Recipes

A private recipe site for the Brewer family: photograph a stack of handwritten cards and get real recipes, with ingredients, brands, ordered steps and side notes, all easy to search.

Working on this repo? Read [context.md](context.md) for the rules and decisions, and [task.md](task.md) for what is next.

The app is Next.js with Tailwind and shadcn/ui. So far it has sign-in, the shared frame (header, theme, Large text), the brand kit, the family feed, the recipe list and recipe page, an admin page, and adding a recipe by typing it in (`/recipes/new`) or scanning photos of it (`/recipes/new/scan`), then editing it, sharing a meal (`/share`), the cook log and a profile for each member.

## How it works

- **Scanning** (`scanRecipe` in `src/lib/ai.ts`): Claude Sonnet reads the photos into a recipe. A second Sonnet call gets that recipe and the photos, and lists what to add, change or remove (`src/lib/recipe/second-look.ts`). Only those lines, and lines the first call was unsure of, are marked for a person to check. A marked ingredient can come with other readings, which a person can pick with one tap (`src/lib/models/recipe/reading.ts`). If the second call fails, the page says the recipe wasn't double-checked.
- **Reading aloud** (`/recipes/new/aloud`): people use the microphone on their phone's keyboard, so the site only ever gets text. Claude Sonnet turns it into a recipe (`src/lib/voice.ts`). No recording is made and no extra key is needed.
- **Tags** (`pickTags` in `src/lib/ai.ts`): once a recipe is text, Claude Haiku picks up to 6 tags from the bank in `src/lib/models/recipe/tag.ts`. Scanned and read-aloud recipes show them on the review page. A typed recipe with no tags gets them when it is saved. If tagging fails, the recipe is saved without them.
- **Saving** (`writeRecipe` in `src/lib/recipe/save.ts`) goes through the `save_recipe` database function, so a recipe is saved completely or not at all, and every save is kept in `recipe_versions`. If someone else saved the recipe while it was open, nothing is replaced and the caller is told who.
- **Search** (`findRecipes` in `src/lib/recipe/find.ts`) covers titles, ingredients, brands, notes, steps, tags and people. It knows kitchen synonyms, forgives misspellings, and asks Claude for other words only when nothing matches.
- **Signing in** takes a phone number on the family list (`members`), with no code sent. A member who has a password is asked for it next; nobody else sees that field. After 10 different wrong numbers or passwords in 15 minutes, a visitor has to wait (`sign_in` in the database keeps count). A signed cookie keeps that device signed in for a year. `src/proxy.ts` turns away anyone without the cookie, and `requireMember` reads the member again on every request, so a removed member is signed out at once.
- **The feed** is the home page (`src/lib/feed.ts`, `src/app/actions/posts.ts`). Anyone can react and comment. Only the person who wrote a post or comment, or an admin, can delete it, and only its author can edit a post. Posts are saved only through the `save_post` database function, so a post is saved completely or not at all.
- **The database** is our own backend, in [backend/](backend/README.md). It answers the same addresses as Supabase. Only the server talks to it, with a secret key. RLS is on for every table with no policies, so the public key can't read anything.

## Design

The design is Tucker's Theme and Brand kit boards. Colors, text sizes and corners are in `src/app/globals.css`, and the shared pieces are in `src/components/ui`. Open `/brand-kit` to see them all.

- Build screens inside `src/app/(app)`, which adds the header. Use the shared pieces, and add a missing one there instead of styling it on a page.
- Size things in `rem` or `em`. Large text makes everything a third bigger by changing the root size from 18px to 24px.
- Large text is saved on the member, so it follows them to every device. A cookie remembers it for the sign-in page.

## Who is signed in

- Start every page, server action and API route that reads or changes anything with `requireMember()` (or `requireAdmin()`) from `src/lib/sign-in/current-member.ts`, and use the `id` it returns. The layout's check doesn't run again when someone moves between pages.
- Both send people to another page when they can't continue. In an API route, call `getCurrentMember()` and answer 401 when it returns null.
- Never take a member's id from the browser.
- **Who may change what:** an admin may add and remove members and change any recipe. Everyone else may change only the recipes they added. `save_recipe_if_unchanged` in the database checks this on every edit, and `writeRecipe` then returns `refused`.
- **Passwords** are set in the database, as salted hashes: `select set_password(id, '...') from members where phone = '...'`. Use `null` to take one off. Setting one doesn't sign out devices that are already signed in.
- `/admin` is for admins only. Make the first admin in the database: `update members set is_admin = true where phone = '...'`.

## Screenshot tests

Every page is compared with its saved picture in `screenshots/pictures`, three ways: on a phone, on a phone with Large text, and on a computer. On GitHub the tests are split across 3 runners (`.github/workflows/screenshots.yml`).

- **Adding a page:** add a test to a `*.shots.ts` file in `screenshots/pages`, then run `pnpm screenshots --update-snapshots` and commit the new pictures. Tests start signed in, as a made-up member. Use `test.use({ admin: true })` for an admin. Pages that show recipes or posts need made-up ones in `screenshots/database/made-up-family.sql`, with fixed dates.
- **When a picture changes:** if you meant it, run the same command and commit the result, so the pull request shows before and after. If a test fails on GitHub, its run has a `screenshots` download with the old picture, the new one and the difference.
- **This repo is public, and so are the pictures.** Never put phone numbers or keys in them. Family recipe cards are fine (Tucker, January 2027).
- Made-up photos are drawings in `screenshots/photos/photos`. A row's `path` is the file's name there.

## Setup

1. `pnpm install`
2. `cp .env.example .env.local` and fill it in.
3. `pnpm dev`, then open http://localhost:3000. Every page except `/login` needs a member, so do step 4 first.
4. Put the result of `openssl rand -base64 32` in `.env.local` as `SESSION_SECRET`. Use the shared backend, or start your own test one with `backend/up.sh` (needs Docker), which applies `supabase/migrations` for you. In your own, add yourself as a member: see [backend/README.md](backend/README.md).

## Scripts

| | |
| --- | --- |
| `pnpm dev` | The site, on your computer |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint |
| `pnpm test` | Unit tests |
| `pnpm screenshots` | Screenshot tests. Needs Docker, and nothing else running or filled in |
| `pnpm typecheck` | Route types and `tsc` |
| `pnpm eval:scan` | Reads photos of real family cards and compares them with what they really say. Passes only at 100%. Needs `ANTHROPIC_API_KEY` and `SCAN_CARDS` in `.env.local`. Each run costs money |
| `pnpm eval:scan --check` | Free. Checks that the card photos and answers fit together, without reading them |
| `pnpm recipes:load DIR` | Adds a folder of typed-out recipes and their photos to the app. Says what it would add until you give `--as=NAME`, the member who publishes them. The folder stays outside this repo |

The cards are the family's own, so they are never in this public repo. `SCAN_CARDS` is the folder they are in: the photos and a `truth.json` laid out like [eval/example.json](eval/example.json). `pie.1.jpg` and `pie.2.jpg` are two photos of one recipe. `pie.glare.1.jpg` is another photo of it, tested against the same answer.
