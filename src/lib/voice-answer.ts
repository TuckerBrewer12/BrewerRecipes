import type { RecipeDraft } from "@/lib/models";
import type { MissingInfo } from "@/lib/recipe/missing";

export const MAX_SAID = 30_000;

export type VoiceAnswer = { draft: RecipeDraft; missing: MissingInfo; reason?: undefined } | { reason: "not-a-recipe" | "failed" };
