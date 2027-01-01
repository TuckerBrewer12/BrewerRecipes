# Family Recipes

A private recipe site for the Brewer family: photograph a stack of handwritten cards and get real recipes, with ingredients, brands, ordered steps and side notes, all easy to search.

Working on this repo? Read [context.md](context.md) for the rules and decisions, and [task.md](task.md) for what is next.

The app is Next.js with Tailwind and shadcn/ui. So far it has sign-in, the shared frame (header, theme, Large text) and the brand kit. The recipe and scan screens are still to come, on top of the recipe classes, database, scanning, search and saving that are already here.

## How it works

- **Scanning** (`scanRecipe` in `src/lib/ai.ts`): two different Claude models read every photo separately, then plain code compares the readings (`src/lib/recipe/crosscheck.ts`). Any disagreement, and anything only one of them saw, is marked for a person to check.
- **Saving** (`writeRecipe` in `src/lib/recipe/save.ts`) goes through the `save_recipe` database function, so a recipe is saved completely or not at all, and every save is kept in `recipe_versions`. If someone else saved the recipe while it was open, nothing is replaced and the caller is told who.
- **Search** (`findRecipes` in `src/lib/recipe/find.ts`) covers titles, ingredients, brands, notes, steps, tags and people. It knows kitchen synonyms, forgives misspellings, and asks Claude for other words only when nothing matches.
- **Signing in** takes a phone number on the family list (`members`), with no password and no code sent. After 10 different wrong numbers in 15 minutes, a visitor has to wait (`sign_in` in the database keeps count). A signed cookie keeps that device signed in for a year. `src/proxy.ts` turns away anyone without the cookie, and `requireMember` reads the member again on every request, so a removed member is signed out at once.
- **The database** is Supabase. Only the server talks to it, with the service role key. RLS is on for every table with no policies, so the public key can't read anything.

## Design

The design is Tucker's Theme and Brand kit boards. Colors, text sizes and corners are in `src/app/globals.css`, and the shared pieces are in `src/components/ui`. Open `/brand-kit` to see them all.

- Build screens inside `src/app/(app)`, which adds the header. Use the shared pieces, and add a missing one there instead of styling it on a page.
- Size things in `rem` or `em`. Large text makes everything a third bigger by changing the root size from 18px to 24px.
- Large text is saved on the member, so it follows them to every device. A cookie remembers it for the sign-in page.

## Who is signed in

- Start every page, server action and API route that reads or changes anything with `requireMember()` (or `requireAdmin()`) from `src/lib/sign-in/current-member.ts`, and use the `id` it returns. The layout's check doesn't run again when someone moves between pages.
- Both send people to another page when they can't continue. In an API route, call `getCurrentMember()` and answer 401 when it returns null.
- Never take a member's id from the browser.

## Setup

1. `pnpm install`
2. `cp .env.example .env.local` and fill it in.
3. `pnpm dev`, then open http://localhost:3000. Every page except `/login` needs a member, so do step 4 first.
4. Put the result of `openssl rand -base64 32` in `.env.local` as `SESSION_SECRET`. Create a Supabase project and apply every file in `supabase/migrations`, oldest first. Then put your own phone number in `supabase/seed.sql`, without committing it, and run that too.

## Scripts

| | |
| --- | --- |
| `pnpm dev` | The site, on your computer |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint |
| `pnpm test` | Unit tests |
| `pnpm typecheck` | Route types and `tsc` |
| `pnpm eval:scan` | Reads the test cards and compares them with what they really say. Passes only at 100%. Needs `ANTHROPIC_API_KEY` in `.env.local` |
| `pnpm eval:cards` | Redraws the drawn test cards from `eval/truth.json` (uses Chrome, or set `CHROMIUM_PATH`) |

`eval/cards` holds 12 cards drawn with cursive fonts. `eval/real` holds real handwritten cards, with credit and licences in [SOURCES.md](eval/real/SOURCES.md).
