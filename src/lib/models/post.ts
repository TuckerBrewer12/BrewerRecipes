import type { Comment } from "./comment";
import type { MemberRef } from "./member";
import type { Reaction } from "./reaction";
import type { RecipeRef } from "./recipe";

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
