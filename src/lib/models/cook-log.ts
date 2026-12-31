import type { MemberRef } from "./member";
import type { RecipeRef } from "./recipe";

export type CookNote = { id: string; by: string; on: string; note: string };

export type CookLogEntry = {
  id: string;
  on: string;
  note: string | null;
  member: MemberRef;
  recipe: RecipeRef;
};
