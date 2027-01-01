import type { MemberRef } from "../people/member";
import type { PersonRef } from "../people/person";
import type { Category } from "./category";
import type { RecipeRef } from "./recipe-ref";

/** What a list of recipes shows. */
export type RecipeCard = RecipeRef & {
  category: Category;
  owner: PersonRef | null;
  uploader: MemberRef;
  timesMade: number;
  photoPath: string | null;
  createdAt: string;
};
