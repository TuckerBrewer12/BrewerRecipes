export const REACTIONS = ["❤️", "😋", "👏"] as const;

export type Reaction = { emoji: string; count: number; mine: boolean };
