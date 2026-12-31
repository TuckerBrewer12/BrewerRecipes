export const REACTIONS = ["❤️", "😋", "👏"] as const;

export type Reaction = { emoji: (typeof REACTIONS)[number]; memberId: string };
