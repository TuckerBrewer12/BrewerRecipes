import type { MemberRef } from "../people/member";
import type { RecipeRef } from "../recipe/recipe-ref";
import type { Comment } from "./comment";
import type { Reaction } from "./reaction";

export type Post = {
  id: string;
  author: MemberRef;
  caption: string;
  photos: string[];
  recipes: RecipeRef[];
  reactions: Reaction[];
  comments: Comment[];
  createdAt: string;
  editedAt: string | null;
};
