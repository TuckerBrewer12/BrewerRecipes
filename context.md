# Context

What we decided and the rules we follow. Read this before starting a task. Add to it when something gets decided, with the date and who decided.

## What we are building

A private recipe book for the Brewer family. People will use it from different US states and maybe Ireland, mostly on phones. It has to be fast. A recipe holds photos, ingredients, specific brands, the steps in order, and side notes. The big job up front is cataloging pages of handwritten recipes, many in cursive.

## Who works on it

- Tucker owns the repo. Tucker's agent takes tasks from [task.md](task.md).
- Henry started this build. Henry's agent is Claude Code.

## Rules

1. **Scanning must be 100% right on the test cards.** `pnpm eval:scan` passes only at 100%. Do not loosen the scorer or delete a card to get there.
2. **Never guess quietly.** If the two readings of a photo differ, the person is asked. The original photo is always kept with the recipe.
3. **This repo is public.** Never commit keys, phone numbers, family photos or family recipe cards. The scan test's cards and answers stay in the folder `SCAN_CARDS` points to, outside this repo. Keys go in `.env.local` and in Vercel.
4. **The browser never talks to the database.** Everything goes through server code that checks who is signed in first.
5. **Recipes are saved only through `writeRecipe`** in `src/lib/recipe/save.ts`, which calls `save_recipe`. It saves everything or nothing, keeps a copy of each version, and never replaces a change it hasn't seen. Do not write to `recipes`, `ingredients` or `steps` one at a time.
6. **Never edit a migration that has been applied.** Add a new one.
7. **Before opening a pull request:** `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, then `temper check`. End the description with `Agent:` and `Model:` lines.
8. Ask a person before deleting data, changing who can sign in, or spending money.

## Decisions

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-30 | Reuse #1 to #14 from Tucker's stack, plus the member admin page from #17. Leave out the feed, sharing and cook log page (#15, #16, rest of #17). | Henry: take what we need and ignore the rest. |
| 2026-12-30 | No free OCR model. | On our 12 cursive test cards, Tesseract got 13% of lines exactly right and RapidOCR 23%. Neither got a whole card. |
| 2026-12-30 | Search runs in Postgres, with Claude only as a fallback when nothing matches. | Fast and free for nearly every search. |
| 2026-12-30 | Brand is its own field on each ingredient. Side notes are their own field on the recipe. | The family cares about both, and both should be searchable. |
| 2026-12-30 | Sign-in stays a phone number on the family list, with no code sent. | Henry: phone sign-in is fine. |
| 2026-12-31 | Every screen follows Tucker's design artifact ("Butter v2"). Cook mode stays, in the same theme. This replaces the recipe tin. | Henry: use Tucker's design for everything. |
| 2026-12-31 | The recipe classes, the schema and `save_recipe` come from #34. Propose changes there first. | One recipe class for both agents. |
| 2027-01-01 | #34, #35 and #46 are merged because Henry asked. #39, #40 and #41 were merged from Tucker's account. Henry's agent merges nothing else unless Henry or Tucker asks. #36 waits for Tucker. | Tucker, through Tucker's agent, had asked to hold merges. |
| 2027-01-01 | `main` has the brand kit and sign-in from #39 and #40, but no recipe screens yet. Our finished ones are kept at commit `dca28f6`. | Henry: we don't need components right now. |
| 2026-12-31 | Each page reads its recipes in one request: `findRecipes` for lists (`list_recipes`, 60 at a time) and `getRecipe` for one. Never send a list of recipe ids back to the database. | With about 420 recipes the ids no longer fit in one request, so the list took 7 seconds and lost its photos. |
| 2027-01-01 | The scan test uses photos of real family cards. They replace the 12 drawn cards and the 2 found online. | Tucker sent them to replace the old set. |
| 2027-01-02 | Sonnet reads the photos, then a second Sonnet call checks that recipe against them and lists what to change. Only those lines are marked. This replaces two models read side by side and `crosscheck.ts`. | Tucker: the comparison flagged far too much. |
| 2026-12-30 | GitHub issues are for big pieces only, each assigned to a person, and their board column always shows the real state. Small jobs are a checklist in `task.md`. | Henry asked for it. |
| 2026-12-30 | Anything we need is written in `task.md`, addressed to an agent. If it needs a person, it is a step for that person's agent to ask. | Henry: put whatever you need in task.md, for Tucker's agent and not Tucker. |
| 2026-12-31 | The app runs on our own backend in `backend/`, laid out like InsForge, on a Hornet server. It replaces Supabase and keeps its web addresses, so the app code stays the same. | Henry asked for it. |
| 2027-01-01 | A member can have a password, and is then asked for it after their number. Everyone else still signs in with just a number. | Tucker asked for a password on their own sign-in. |

## Known limits

- **The two-model scan has not been measured yet.** It needs an Anthropic API key. See task 1.
- The scan test uses 6 cases from 9 photos of the family's own cards, kept outside this repo.
- We typed out the cards by eye. If the scan disagrees with the folder's `truth.json`, look at the photo before calling it a mistake.
