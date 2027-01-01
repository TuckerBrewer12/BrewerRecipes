import "server-only";

import { NotARecipe, recipeFromSpeech } from "@/lib/ai";
import { hasKey } from "@/lib/keys";
import type { RecipeDraft } from "@/lib/models";
import { peopleNames } from "@/lib/people";
import type { MissingInfo } from "@/lib/recipe/missing";

export type VoiceAnswer = { draft: RecipeDraft; missing: MissingInfo; reason?: undefined } | { reason: "not-a-recipe" | "failed" };

/** Reading aloud needs a second AI company's key. Until it is set, don't offer it. */
export const canReadAloud = () => hasKey("OPENAI_API_KEY");

/** The route that calls this needs a `maxDuration` above 90 seconds. */
export async function recipeFromWords(said: string): Promise<VoiceAnswer> {
  try {
    return await recipeFromSpeech(said, await peopleNames(), AbortSignal.timeout(90_000));
  } catch (err) {
    if (err instanceof NotARecipe) return { reason: "not-a-recipe" };
    console.error("reading aloud failed", err);
    return { reason: "failed" };
  }
}
