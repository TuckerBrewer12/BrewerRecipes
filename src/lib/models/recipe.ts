import type { Category } from "./category";
import type { Comment } from "./comment";
import type { CookNote } from "./cook-log";
import type { Ingredient } from "./ingredient";
import type { MemberRef } from "./member";
import type { PersonRef } from "./person";
import type { RecipeImage } from "./recipe-image";
import type { Step } from "./step";

export type RecipeRef = { id: string; title: string };

export type Recipe = RecipeRef & {
  category: Category;
  tags: string[];
  makes: string | null;
  prepTime: string | null;
  cookTime: string | null;
  source: string | null;
  sideNotes: string | null;
  owner: PersonRef | null;
  uploader: MemberRef;
  editor: MemberRef | null;
  basedOn: (RecipeRef & { ownerName: string | null }) | null;
  createdAt: string;
  updatedAt: string;
  ingredients: Ingredient[];
  steps: Step[];
  originals: RecipeImage[];
  photoUrl: string | null;
  timesMade: number;
  lastMade: { on: string; by: string } | null;
  notes: CookNote[];
  comments: Comment[];
};

export type RecipeCard = Pick<Recipe, "id" | "title" | "category" | "owner" | "uploader" | "timesMade" | "photoUrl" | "createdAt">;
