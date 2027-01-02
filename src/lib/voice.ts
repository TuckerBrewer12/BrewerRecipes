import "server-only";

import { NotARecipe, recipeFromSpeech } from "@/lib/ai";
import { peopleNames } from "@/lib/people";
import type { VoiceAnswer } from "@/lib/voice-answer";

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
