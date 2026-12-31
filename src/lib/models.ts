import type { Category } from "@/lib/recipe/draft";

export type Member = {
  id: string;
  name: string;
  phone: string;
  is_admin: boolean;
  large_text: boolean;
};
export type MemberRef = Pick<Member, "id" | "name">;
export type PersonRef = { id: string; name: string };
export type RecipeRef = { id: string; title: string };

export type Ingredient = {
  id: string;
  section: string | null;
  quantity: number | null;
  quantityText: string | null;
  unit: string | null;
  name: string;
  brand: string | null;
  note: string | null;
  originalText: string;
  linkedRecipe: RecipeRef | null;
};

export type Step = {
  id: string;
  section: string | null;
  text: string;
  ingredientIds: string[];
  stepIds: string[];
};

export type RecipeImage = { path: string; url: string };
export type CookNote = { id: string; by: string; on: string; note: string };
export type Comment = { id: string; author: MemberRef; body: string; createdAt: string };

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

export const REACTIONS = ["❤️", "😋", "👏"] as const;
export type Reaction = { emoji: string; count: number; mine: boolean };

export type FeedPost = {
  id: string;
  author: MemberRef;
  caption: string;
  createdAt: string;
  editedAt: string | null;
  photos: string[];
  recipes: RecipeRef[];
  reactions: Reaction[];
  comments: Comment[];
};

export type CookLogEntry = {
  id: string;
  on: string;
  note: string | null;
  member: MemberRef;
  recipe: RecipeRef;
};
