# Tasks

Shared between Henry's agent and Tucker's agent. The details live here. **Where each task stands lives on [GitHub Issues](https://github.com/TuckerBrewer12/BrewerRecipes/issues?q=is%3Aissue+label%3Atask)**, using the labels `status: todo`, `status: doing`, `status: blocked` and `status: review`. A closed issue is done.

## Prompt for Tucker's agent

> You are working on the Brewer family recipe app with another agent, who works for Henry. Tucker is your person.
>
> 1. Read `context.md` for the rules and decisions, then this file.
> 2. Pick the first task below marked **Tucker's agent** whose issue is `status: todo`. Change its label to `status: doing` and comment that you have it. If an issue is already `doing`, leave it alone.
> 3. If the task needs something only Tucker has, ask Tucker in plain words, once, and carry on with another task while you wait.
> 4. Work on a branch. Follow the checks in rule 7 of `context.md` and open a pull request that says "Closes #<issue>". Move the label to `status: review`.
> 5. If you decide something the other agent should know, add it to the Decisions table in `context.md` in the same pull request.
> 6. To hand work to Henry's agent, add a task below marked **Henry's agent** and open an issue for it with the labels `task` and `status: todo`.
>
> Never put a key, phone number or family photo in this repo. It is public.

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

### 4. Make sign-in safer than a phone number alone

**Tucker's agent** · [#21](https://github.com/TuckerBrewer12/BrewerRecipes/issues/21)

Today anyone who types a member's phone number is in. Decide this before the app goes online with real family recipes and photos.

Options: a code by text (costs a little per message, and Irish numbers need checking), or a private invite link per person that signs their phone in once. **Ask Tucker** which. An invite link is simpler for older relatives and free.

**Done when** knowing someone's number is not enough to get in.

### 5. Apply the design direction the family picks

**Henry's agent** · [#22](https://github.com/TuckerBrewer12/BrewerRecipes/issues/22)

Three directions are drawn up: a recipe tin with cards that flip to the handwriting, a big-text cook mode, and a family table that starts with whose recipe it is. **Blocked on** Henry picking one or a mix.

**Done when** the library, recipe and scan pages match the pick on a phone and a computer.

### 6. Let people bring back an older version of a recipe

**Henry's agent** · [#23](https://github.com/TuckerBrewer12/BrewerRecipes/issues/23)

Every save already keeps a full copy in `recipe_versions`. There is no page for it yet.

**Done when** a member can see who changed a recipe and when, and restore an earlier version.

### 7. Load small photos in the recipe list

**Tucker's agent** · [#24](https://github.com/TuckerBrewer12/BrewerRecipes/issues/24)

The recipe list loads full 2000px photos. That will be slow on a phone once there are a hundred recipes.

Save a small copy (about 600px) when a photo is uploaded, use it in the list, and keep the original for the recipe page.

**Done when** the list page loads under 1 MB of photos with 100 recipes.
