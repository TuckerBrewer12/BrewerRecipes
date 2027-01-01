# Family Recipes

A private recipe site for the Brewer family: photograph a stack of handwritten cards and get real recipes, with ingredients, brands, ordered steps and side notes, all easy to search.

Working on this repo? Read [context.md](context.md) for the rules and decisions, and [task.md](task.md) for what is next.

There are no screens yet. What is here is the part under them: the recipe classes, the database, scanning, search and saving.

## How it works

- **Scanning** (`scanRecipe` in `src/lib/ai.ts`): two different Claude models read every photo separately, then plain code compares the readings (`src/lib/recipe/crosscheck.ts`). Any disagreement, and anything only one of them saw, is marked for a person to check.
- **Saving** (`writeRecipe` in `src/lib/recipe/save.ts`) goes through the `save_recipe` database function, so a recipe is saved completely or not at all, and every save is kept in `recipe_versions`. If someone else saved the recipe while it was open, nothing is replaced and the caller is told who.
- **Search** (`findRecipes` in `src/lib/recipe/find.ts`) covers titles, ingredients, brands, notes, steps, tags and people. It knows kitchen synonyms, forgives misspellings, and asks Claude for other words only when nothing matches.
- **The database** is our own backend, in [backend/](backend/README.md). It answers the same addresses as Supabase. Only the server talks to it, with a secret key. RLS is on for every table with no policies, so the public key can't read anything.

## Setup

1. `pnpm install`
2. `cp .env.example .env.local` and fill it in.
3. Use the shared backend, or start your own test one with `backend/up.sh` (needs Docker). It applies `supabase/migrations` for you.

## Scripts

| | |
| --- | --- |
| `pnpm test` | Unit tests |
| `pnpm typecheck` | `tsc` |
| `pnpm eval:scan` | Reads the test cards and compares them with what they really say. Passes only at 100%. Needs `ANTHROPIC_API_KEY` in `.env.local` |
| `pnpm eval:cards` | Redraws the drawn test cards from `eval/truth.json` (uses Chrome, or set `CHROMIUM_PATH`) |

`eval/cards` holds 12 cards drawn with cursive fonts. `eval/real` holds real handwritten cards, with credit and licences in [SOURCES.md](eval/real/SOURCES.md).
