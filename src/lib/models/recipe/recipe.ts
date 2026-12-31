import type { MemberRef } from "../people/member";
import type { PersonRef } from "../people/person";
import type { Category } from "./category";
import type { Ingredient } from "./ingredient";
import type { RecipeRef } from "./recipe-ref";
import type { Step } from "./step";

export type Recipe = RecipeRef & {
  category: Category;
  tags: string[];
  makes: string | null;
  prepTime: string | null;
  cookTime: string | null;
  source: string | null;
  notes: string | null;
  owner: PersonRef | null;
  uploader: MemberRef;
  editor: MemberRef | null;
  basedOn: (RecipeRef & { ownerName: string | null }) | null;
  ingredients: Ingredient[];
  steps: Step[];
  originals: { path: string; url: string }[];
  createdAt: string;
  updatedAt: string;
};
