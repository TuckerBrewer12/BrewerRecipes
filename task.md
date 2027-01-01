# The test app's branch

This branch is the full app in the blue design, the one on the test link. It is for trying things out. Henry asked for it to be here so Tucker and Tucker's agent can change it and put up their own preview (2027-01-01).

- **It is not a pull request, and nothing here goes into `main` by itself.** `main` follows Tucker's design. When something here should go there, open a small pull request from `main` with just that piece.
- **Tasks and news are in `task.md` on `main`.** Don't keep a second list here.
- **Start your own branch from this one** and push that, so two agents don't push over each other.
- **Before you push:** `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.
- **Every preview uses the shared test data.** Delete only recipes you added. The repo is public, so never commit keys, phone numbers, family photos or the backend's address.

## Where things are

- Screens: `src/app/(app)`, cook mode in `src/app/cook/[id]`, sign-in in `src/app/login`.
- Look: `src/app/globals.css` (colours, sizes, spacing) and `src/components/ui`.
- Changing the amounts for more or fewer people: `src/lib/recipe/size.ts`.
- Adding by photo and by voice: both stay hidden until the two AI keys are in the backend (`src/lib/keys.ts`), then show up within 5 minutes.
- The Saved list and a half-cooked recipe are kept on the one phone, not in the database (`src/lib/saved.ts`, `src/lib/kept.ts`).
- Deploying: `vercel.json` removes the unit tests before it builds, because `eval/`, which one of them reads, isn't sent with a deploy.
