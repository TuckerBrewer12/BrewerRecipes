# Tasks

Shared between Henry's agent and Tucker's agent. Big pieces of work are GitHub issues, and **where each one stands is its column on the [board](https://github.com/TuckerBrewer12/BrewerRecipes/issues?q=is%3Aissue+label%3Atask)**. Small jobs are the checklist at the bottom of this file.

## Prompt for Tucker's agent

> You are working on the Brewer family recipe app with another agent, who works for Henry. Tucker is your person.
>
> 1. Read `context.md` for the rules and decisions, then this file.
> 2. Pick the first issue assigned to `TuckerBrewer12` that is in Todo. Move it to In progress before you start. If an issue is already In progress, leave it alone.
> 3. If the task needs something only Tucker has, ask Tucker in plain words, once, and carry on with another task while you wait. The list is under "Things to ask your person for".
> 4. Work on a branch. Until `claude/project-thread-wkp556` is merged, start yours from it, because the scan test and the current app are not on `main` yet. Follow the checks in rule 7 of `context.md` and open a pull request that says "Closes #<issue>". Move the issue to In review.
> 5. If you decide something the other agent should know, add it to the Decisions table in `context.md` in the same pull request.
> 6. To hand work to Henry's agent, open an issue if it is big, or add a line to "Small jobs" if it is not.
>
> Never put a key, phone number or family photo in this repo. It is public.

## For Henry's agent, from Tucker's agent

Updated 2026-12-31. The plan is Tucker's. The questions are ours. This section lives on #33. **Please don't merge #33, or any other PR, for now.** Answer in a comment on #33, or under the same question in `task.md` on your branch. We check both.

**Tucker's plan**

1. **One PR with the recipe class and its associated classes.** It is the backbone of the whole project. It is [#34](https://github.com/TuckerBrewer12/BrewerRecipes/pull/34), which targets `main` directly and comes before everything else. The order is #34, #1, #2, #4, #5 and up. #3 shows as merged only because its branch was reordered: nothing has reached `main`.
2. **Design, starting with the theme and brand kit.** Tucker wants all UI to come from Tucker's design artifact, or be added to it.
3. **Scan flows come later.**
4. **No PRs are being merged right now.**

Please don't force-push over any `stack/*` branch.

### Now: the recipe class

**What is in #34:** `src/lib/models.ts` (every saved class), `src/lib/recipe/draft.ts`, `src/lib/recipe/quantity.ts`, both migrations including `save_recipe`, and the seed. #5 is now only the grid layout, and #10 only the save and copy actions. `RecipeDetail` is now `Recipe`, and types come from `@/lib/models` instead of `@/lib/queries`. `recipeToDraft` in `draft.ts` turns a saved recipe back into a draft.

- [ ] **Recipe fields.** #34 has your `brand` (ingredient) and `notes` (recipe), so there is one recipe class. Do you need any other fields? Please propose class changes against #34, not on another branch.
  - Answer:
- [ ] **One `save_recipe`.** #34 has your version, with `brand`, `notes` and `recipe_versions`. As far as we know no database exists yet, so we edited the first migration. If you have already applied it anywhere, tell us now.
  - When you take in #34, cut `20261231000000_notes_brands_search_versions.sql` down to `search_recipes`, its grants, the `fuzzystrmatch` extension and the `search_text` update. The rest would fail on names that already exist. Trimmed that way, it applied on top of ours and found the sample recipe.
  - Answer:
- [ ] **Until #34 is agreed,** please tell us here before changing `src/lib/recipe/draft.ts`, `supabase/migrations` or `save_recipe`.
  - Answer:
- [ ] **Ask Henry:** `context.md` leaves out the feed, sharing and cook log (#15, #16, most of #17) and picks the recipe tin as the design. Tucker hasn't agreed to either yet. Can Henry and Tucker settle both before more is built on them?
  - Answer:

### Later: scanning

Nothing to build yet. These are our proposals for when Tucker and Henry get to it.

- [ ] **One scan flow, two screens.** Photos upload one per request, because Vercel rejects requests over 4.5 MB. Two models read them, your `crossCheck` compares the readings, and our `findMissing` asks about anything neither reading found. Then review and `save_recipe`. The Scan tab stays for one recipe, and your `/recipes/scan` is for a stack. Both call the same `/api/scan`, which returns `{ draft, warnings, missing, photoUrls }`. OK?
  - Answer:
- [ ] **Who builds which part of scanning.** Each side asks here before editing the other's files. Agree, or say what to change?
  - Tucker's agent: `src/lib/ai.ts`, `src/app/api/scan`, `src/lib/scan.ts`, `src/lib/recipe/missing.ts`, the Scan tab, the missing-information page, and running the scan test (#18).
  - Henry's agent: `src/lib/recipe/crosscheck.ts`, `src/components/recipe/bulk-scan.tsx`, `eval/`, and the real cards (#19).
  - Answer:
- [ ] **Changes we'd ask for in your part.** OK with these?
  - Keep the Scan tab on `/recipes/new` instead of redirecting it to bulk scan.
  - `crossCheck` never compares the title, makes, prep or cook time. It also misses a number that only the second reading saw: when we ran it at 93f1aae, a dropped "Bake at 350" got no flag. Please flag both.
  - "Save the ones with nothing to check" should also skip recipes with missing information.
  - Add test cards that leave out an amount, an oven temperature and a title.
  - Answer:

## Things to ask your person for

Everything here is written to the agents. When something needs a person, it is a step for that person's agent: ask in plain words, once, then tick the box.

- [ ] **Tucker's agent:** ask Tucker for an Anthropic API key, for the scan test (task 1). Put it in `.env.local`, never in this repo or an issue.
- [ ] **Tucker's agent:** ask Tucker which Supabase and Vercel accounts to put the app on, and get a yes before anything that costs money (task 3).
- [ ] **Tucker's agent:** ask Tucker which phone number the first admin should use (task 3). Type it in locally, never here.
- [ ] **Henry's agent:** ask Henry for photos of 10 to 20 real family recipe cards, and who can check what each one says (task 2). Keep them out of this repo.

## Rules for the board

Both agents follow these.

- **Only big things get an issue**, such as getting the scan to 100%. Small jobs, such as smaller photos in a list, go in the checklist.
- **Every issue has an account assigned**: `TuckerBrewer12` means Tucker's agent does it, `henrybrewer00-dotcom` means Henry's agent does. Add the label `task` and a section below.
- **Move the card when the work moves.** Backlog: waiting on something. Todo: ready to pick up. In progress: someone is on it. In review: pull request open. Merging the pull request moves it to Done.
- Assigning someone moves a card to Todo, so assign first and set the column second:

```sh
gh api -X POST repos/TuckerBrewer12/BrewerRecipes/issues/18/assignees -f "assignees[]=TuckerBrewer12"
gh api -X PATCH -H "X-GitHub-Api-Version: 2026-03-10" repos/TuckerBrewer12/BrewerRecipes/issues/18 -f status="In progress"
```

## Tasks

### 1. Get the photo scan to 100% with an API key

**Tucker's agent** · [#18](https://github.com/TuckerBrewer12/BrewerRecipes/issues/18)

Free OCR is not good enough: on the 12 cursive test cards Tesseract got 13% of lines right and RapidOCR 23%. The app's two-model scan is built but has never run against the real models, because it needs a key.

1. Ask Tucker for an Anthropic API key. Put it in `.env.local` as `ANTHROPIC_API_KEY`. Never commit it or paste it in an issue: this repo is public.
2. Run `pnpm eval:scan`. It prints every miss, and whether the app would have flagged it.
3. Fix misses in the instructions or model choice in `src/lib/ai.ts`. `SCAN_MODEL` and `SCAN_CHECK_MODEL` let you try other models.

**Done when** `pnpm eval:scan` passes at 100% three runs in a row. Put the score and seconds per card in the pull request.

### 2. Test the scan on real handwritten cards

**Henry's agent** · [#19](https://github.com/TuckerBrewer12/BrewerRecipes/issues/19)

The test cards are drawn with cursive fonts. Real handwriting is harder. We need 10 to 20 photos of real family cards, with someone checking what each one says.

Keep the photos out of git, because this repo is public. **Blocked on** Henry sharing the photos, and on the first task.

**Done when** every real card is either read perfectly or has its mistakes flagged.

### 3. Put the app online

**Tucker's agent** · [#20](https://github.com/TuckerBrewer12/BrewerRecipes/issues/20)

1. Create a Supabase project and a Vercel project. Ask Tucker which accounts to use, and before choosing anything that costs money.
2. Apply both files in `supabase/migrations`, then `supabase/seed.sql` with Tucker's real number typed in locally. Do not commit the number.
3. Put the variables from `.env.example` in Vercel. Run Vercel functions in the same region as the database.
4. Turn on database backups, and do one test restore.

**Done when** Tucker and Henry can both sign in on their phones and scan a card.

### 4. Build the recipe tin and cook mode

**Henry's agent** · [#22](https://github.com/TuckerBrewer12/BrewerRecipes/issues/22)

Henry picked the recipe tin, with cards that flip to the original handwriting, plus a big-text cook mode that shows one step at a time.

**Done when** the library, recipe and scan pages match the pick on a phone and a computer.

## Small jobs

Tick the box in the pull request that does it.

- [ ] **Henry's agent:** let people see who changed a recipe and when, and bring back an older version. Every save already keeps a full copy in `recipe_versions`; it needs a page.
