import type { MemberRef } from "../people/member";
import type { RecipeRef } from "../recipe/recipe-ref";

export type CookLog = {
  id: string;
  recipe: RecipeRef;
  member: MemberRef;
  cookedOn: string;
  note: string | null;
};
