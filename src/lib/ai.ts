import "server-only";
import { anthropic, type AnthropicLanguageModelOptions } from "@ai-sdk/anthropic";
import { generateText, Output, type ModelMessage } from "ai";
import { z } from "zod";

import { hasKey } from "@/lib/keys";
import { CATEGORIES, ingredientLine, newKey, TAG_BANK, TAGS, usableReadings, type IngredientDraft, type RecipeDraft } from "@/lib/models";
import { findMissing, type MissingInfo } from "@/lib/recipe/missing";
import { applyChanges, changesSchema, forSecondLook, type Changes } from "@/lib/recipe/second-look";

const PARSE_MODEL = anthropic(process.env.SCAN_MODEL || "claude-sonnet-5-6");
const SMALL_MODEL = anthropic("claude-haiku-5-5");

/** Call before using any model: it gets the key from our backend when it isn't set here. */
async function needKey() {
  if (!(await hasKey("ANTHROPIC_API_KEY"))) throw new Error("ANTHROPIC_API_KEY is not set, here or in the backend");
}

const aiRecipeSchema = z.object({
  isRecipe: z.boolean().describe("False if the photos are not a recipe, or none of it can be read."),
  title: z.string().describe("Recipe title as written. Empty if the card has none."),
  ownerName: z
    .string()
    .nullable()
    .describe("Whose recipe this is, if the card says (e.g. 'From the kitchen of Ruth'). Otherwise null."),
  category: z.enum(CATEGORIES),
  makes: z.string().describe("Servings or yield as written, e.g. 'Serves 6' or 'One 8x8 pan'. Empty if not given."),
  prepTime: z.string().describe("Empty if not given."),
  cookTime: z.string().describe("Empty if not given."),
  source: z.string().describe("Cookbook, website or person credited on the card. Empty if none."),
  notes: z
    .string()
    .describe("Side notes on the card that are not steps: tips, swaps, where to buy something, who it came from, memories. Copy them as written. Empty if none."),
  ingredients: z.array(
    z.object({
      section: z.string().nullable().describe("Section heading this ingredient sits under, e.g. 'For the crust'. Null if none."),
      quantity: z.string().describe("Amount exactly as written: '1/4', '1 1/2', '2-3'. Empty if none."),
      unit: z.string().describe("Unit as written: 'cup', 'tsp', 'T', 'oz', 'large'. Empty if none."),
      name: z.string().describe("The ingredient without its brand: 'cocoa powder', not 'Hershey's cocoa powder'. Keep words written before it: 'cold buttermilk', 'chopped pecans', 'ripe bananas'."),
      brand: z.string().nullable().describe("Brand named on the line, e.g. 'Hershey's' or 'Crisco'. Null if none."),
      note: z.string().describe("Words written after the ingredient on its line: 'softened', 'or very strong coffee'. Only words from the card, never an explanation. Empty if none."),
      originalText: z.string().describe("The whole ingredient line exactly as written."),
      uncertain: z
        .string()
        .nullable()
        .describe("If any part of this line was hard to read or ambiguous, say what in a few words. Otherwise null."),
      otherReadings: z
        .array(
          z.object({
            label: z.string().describe("What it would be instead, as a question of a few words: '1 cup?'"),
            lines: z.array(z.object({ quantity: z.string(), unit: z.string(), name: z.string(), brand: z.string(), note: z.string() })).describe("The complete ingredient line or lines to use instead."),
          }),
        )
        .describe("If this line is uncertain and could mean something else, each other meaning, most likely first. Otherwise empty."),
      amountMissing: z
        .boolean()
        .describe("True if the card gives no amount and a cook would need one. False for 'to taste', garnishes and greasing a pan."),
    }),
  ),
  steps: z.array(
    z.object({
      text: z.string().describe("One sentence from the card, in the card's own words."),
      usesIngredients: z
        .array(z.number().int())
        .describe("0-based indexes of the ingredients this step adds or works on."),
      usesSteps: z
        .array(z.number().int())
        .describe("0-based indexes of earlier steps whose result this step continues with. Usually the previous step."),
      uncertain: z.string().nullable().describe("What was hard to read in this step, in a few words. Otherwise null."),
      question: z
        .string()
        .nullable()
        .describe(
          "If the step leaves out something a cook needs and the card doesn't say it anywhere, one short question asking for it, e.g. 'What oven temperature, and for how long?'. Otherwise null.",
        ),
    }),
  ),
});

const INSTRUCTIONS = `You turn family recipes into structured data for a family recipe website.
The input is a photo of a recipe card or cookbook page (possibly handwritten, possibly several photos of one recipe).

Rules:
- Copy quantities and units exactly as written. Do not convert or round.
- Use the card's own words everywhere, in the order they are written. Don't explain, reword, expand short forms or add words.
- Make each sentence of the method one step. Don't split a sentence or join two.
- If the card only brackets ingredients with a word such as "cream" or "sift together", make that a step in those words, and list the bracketed ingredients it uses.
- List an ingredient that is only mentioned in the method just as the method names it, with nothing added.
- Steps that only prepare equipment ("Preheat the oven", "Grease a pan") use no ingredients and no earlier steps.
- For every other step, list which ingredients it adds and which earlier step's result it continues with. This builds a diagram of the recipe, so be precise: an ingredient belongs to the step where it first goes in.
- The card may be in cursive. Read fractions, "T" (tablespoon) against "t" (teaspoon), and 1 against 7 with extra care, and use the rest of the recipe to settle a word.
- Keep words that are crossed out on the card out of the recipe. Include corrections written over or beside them.
- If something is unreadable or ambiguous, make your best guess and explain briefly in "uncertain". Never invent ingredients that aren't there.
- When an amount, temperature or time is simply not on the card, don't fill it in and don't call it "uncertain". Mark it with "amountMissing" or "question", so the family can answer.
- Only ask about things the recipe can't be cooked without. Most steps need no question.
- If the photos are not a recipe, set "isRecipe" to false and return empty text and lists.`;

const SPOKEN = `You turn family recipes into structured data for a family recipe website.
The input is what someone said while reading a recipe aloud, written down by a phone or computer, or typed. It may have no punctuation. Where a field says "card", it means what they said.

Rules:
- Use their own words, in the order they said them. Don't explain, reword or add words.
- Write amounts the way a recipe card does: "one and a half cups" is quantity "1 1/2", unit "cups". Write temperatures and times in numbers too: "350°", "20 minutes". Do not convert or round.
- Leave out everything that isn't the recipe: "um", "let me see", "next", and talk with someone else in the room.
- When they correct themselves, keep only the correction.
- The computer may have misheard a word. If the rest of the recipe makes the right word clear, such as "flour" for "flower", use it. If you are guessing, say so briefly in "uncertain". Never invent ingredients that aren't there.
- Make each sentence of the method one step. Split a long run of "and then" into one step for each action.
- List an ingredient that is only mentioned in the method just as they named it, with nothing added.
- Steps that only prepare equipment ("Preheat the oven", "Grease a pan") use no ingredients and no earlier steps.
- For every other step, list which ingredients it adds and which earlier step's result it continues with. This builds a diagram of the recipe, so be precise: an ingredient belongs to the step where it first goes in.
- Stories and tips about the recipe go in "notes".
- When an amount, temperature or time was not said, don't fill it in and don't call it "uncertain". Mark it with "amountMissing" or "question", so the family can answer.
- Only ask about things the recipe can't be cooked without. Most steps need no question.
- If it is not a recipe, set "isRecipe" to false and return empty text and lists.`;

/** The photos or the words hold something else, or nothing that can be made out. */
export class NotARecipe extends Error {
  constructor() {
    super("no recipe in this");
  }
}

type Hints = Parameters<typeof findMissing>[1];

async function parseRecipe(input: {
  images?: { data: Uint8Array; mediaType: string }[];
  transcript?: string;
  knownPeople: string[];
  signal?: AbortSignal;
}): Promise<{ draft: RecipeDraft; hints: Hints }> {
  const content: Extract<ModelMessage, { role: "user" }>["content"] = [];
  for (const img of input.images ?? []) {
    content.push({ type: "file", mediaType: img.mediaType, data: img.data });
  }
  if (input.transcript !== undefined) content.push({ type: "text", text: `<said>\n${input.transcript}\n</said>` });
  content.push({
    type: "text",
    text:
      `People already in the family list (use the same spelling if the card names one of them): ${input.knownPeople.join(", ") || "none yet"}.`,
  });

  const { output } = await generateText({
    model: PARSE_MODEL,
    system: input.transcript === undefined ? INSTRUCTIONS : SPOKEN,
    messages: [{ role: "user", content }],
    output: Output.object({ schema: aiRecipeSchema }),
    abortSignal: input.signal,
  });

  if (!output.isRecipe || output.ingredients.length + output.steps.length === 0) throw new NotARecipe();
  return toDraft(output);
}

type Photo = { data: Uint8Array; mediaType: string };

const SECOND_LOOK = `Someone read a family recipe card into the recipe below. Check their work against the photos, word by word and number by number.
List only what has to change for the recipe to say what the card says: something misread, a line left out, or a line that isn't on the card.
- The card's own words and spelling are right, even when they look odd. Words crossed out on the card don't count.
- Don't reword, tidy up, reorder, split or join lines, or move words to another field.
- In a line you replace, give every field, also the ones that stay the same.
- If everything is right, return empty lists.`;

/** Checks a recipe against the photos it was read from, and lists what to change. */
export async function lookAgain(images: Photo[], draft: RecipeDraft, signal: AbortSignal): Promise<Changes> {
  const { output } = await generateText({
    model: PARSE_MODEL,
    system: SECOND_LOOK,
    messages: [
      {
        role: "user",
        content: [
          ...images.map((i) => ({ type: "file" as const, mediaType: i.mediaType, data: i.data })),
          { type: "text", text: JSON.stringify(forSecondLook(draft)) },
        ],
      },
    ],
    output: Output.object({ schema: changesSchema }),
    abortSignal: signal,
  });
  return output;
}

export const READ_ONCE = "This wasn’t double-checked, so compare it with the photo.";

export type Scan = { draft: RecipeDraft; warnings: string[]; missing: MissingInfo };

/** Reads the photos into a recipe, then checks it against them. `onFirst` gets the recipe before it is checked. */
export async function scanRecipe(
  images: Photo[],
  knownPeople: string[],
  signal: AbortSignal = AbortSignal.timeout(90_000),
  onFirst?: (draft: RecipeDraft) => void,
): Promise<Scan> {
  await needKey();
  const { draft: first, hints } = await parseRecipe({ images, knownPeople, signal });
  onFirst?.(first);
  const changes = await lookAgain(images, first, signal).catch((err) => {
    console.error("second look failed", err);
    return null;
  });
  const { draft, warnings } = changes ? applyChanges(first, changes) : { draft: first, warnings: [READ_ONCE] };
  // A step that now says something else may have answered its question.
  const stepQuestions = hints.stepQuestions.filter((q) => draft.steps.find((s) => s.key === q.key)?.text === first.steps.find((s) => s.key === q.key)?.text);
  return { draft, warnings, missing: findMissing(draft, { ...hints, stepQuestions }) };
}

/** Turns what someone said into a recipe, and lists what they left out. */
export async function recipeFromSpeech(transcript: string, knownPeople: string[], signal: AbortSignal): Promise<{ draft: RecipeDraft; missing: MissingInfo }> {
  await needKey();
  const { draft, hints } = await parseRecipe({ transcript, knownPeople, signal });
  return { draft, missing: findMissing(draft, hints) };
}

const MAX_TAGS = 6;
const TAGGING = `You tag recipes for a family recipe website, so people can find them.
Pick the tags that plainly fit, at most ${MAX_TAGS}, most useful first. Two or three good ones are better than six. None is fine.
- Tag a main ingredient or a flavor only when the dish is known for it, not for everything in it.
- Tag an occasion or a style only when the recipe names it or is well known for it.
- "Quick" means 30 minutes or less in all, and "Vegetarian" means no meat, fish, broth or gelatin. When the recipe doesn't say enough, leave them out.

The tags:
${Object.entries(TAG_BANK).map(([kind, tags]) => `${kind}: ${tags.join(", ")}`).join("\n")}`;

/** Picks tags from the bank. Gives none if the AI is off or slow, because a recipe is fine without them. */
export async function pickTags(draft: RecipeDraft): Promise<string[]> {
  try {
    await needKey();
    const { title, category, prepTime, cookTime, notes, ingredients, steps } = draft;
    const { output } = await generateText({
      model: SMALL_MODEL,
      system: TAGGING,
      messages: [
        {
          role: "user",
          content: [title, category, prepTime && `Prep: ${prepTime}`, cookTime && `Cook: ${cookTime}`, ...ingredients.map(ingredientLine), ...steps.map((s) => s.text), notes]
            .filter(Boolean)
            .join("\n")
            .slice(0, 8000),
        },
      ],
      providerOptions: { anthropic: { effort: "low" } satisfies AnthropicLanguageModelOptions },
      output: Output.object({ schema: z.object({ tags: z.array(z.enum(TAGS)) }) }),
      abortSignal: AbortSignal.timeout(5000),
    });
    return [...new Set(output.tags)].slice(0, MAX_TAGS);
  } catch (err) {
    console.error("tagging failed", err);
    return [];
  }
}

/** Other words to search for when nothing matched, like "something cozy" → stew, soup. Throws if the AI is off or slow. */
export async function suggestSearchTerms(q: string): Promise<string[]> {
  await needKey();
  try {
    const { output } = await generateText({
      model: SMALL_MODEL,
      system:
        "Someone searched their family's recipe book and nothing matched. Give up to 8 single words or short phrases likely to appear in the titles or ingredients of recipes they would be happy to find. Most likely first.",
      messages: [{ role: "user", content: q.slice(0, 200) }],
      output: Output.object({ schema: z.object({ terms: z.array(z.string()) }) }),
      abortSignal: AbortSignal.timeout(4000),
    });
    return output.terms.map((t) => t.toLowerCase().trim()).filter(Boolean).slice(0, 8);
  } catch (err) {
    console.error("search suggestions failed", err);
    throw err;
  }
}

function toDraft(ai: z.infer<typeof aiRecipeSchema>): { draft: RecipeDraft; hints: Hints } {
  const ingredients = ai.ingredients.map((i): IngredientDraft => {
    const row: IngredientDraft = {
      key: newKey(),
      section: i.section,
      quantity: i.quantity,
      unit: i.unit,
      name: i.name,
      brand: i.brand ?? "",
      note: i.note,
      originalText: i.originalText,
      uncertain: i.uncertain,
    };
    return i.uncertain ? { ...row, readings: usableReadings(i.otherReadings, row) } : row;
  });
  const stepKeys = ai.steps.map(() => newKey());
  const steps = ai.steps.map((s, idx) => ({
    key: stepKeys[idx],
    text: s.text,
    uncertain: s.uncertain,
    uses: [
      ...s.usesIngredients.filter((n) => n >= 0 && n < ingredients.length).map((n) => ingredients[n].key),
      ...s.usesSteps.filter((n) => n >= 0 && n < idx).map((n) => stepKeys[n]),
    ],
  }));
  const draft: RecipeDraft = {
    title: ai.title,
    ownerName: ai.ownerName ?? "",
    category: ai.category,
    tags: [],
    makes: ai.makes,
    prepTime: ai.prepTime,
    cookTime: ai.cookTime,
    source: ai.source,
    notes: ai.notes,
    ingredients,
    steps,
    originalImagePaths: [],
  };
  return {
    draft,
    hints: {
      ingredientsNeedingAmount: ingredients.filter((_, n) => ai.ingredients[n].amountMissing).map((i) => i.key),
      stepQuestions: ai.steps.flatMap((s, n) => (s.question ? [{ key: stepKeys[n], question: s.question }] : [])),
    },
  };
}
