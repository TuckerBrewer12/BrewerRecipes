import Link from "next/link";
import { BookIcon } from "lucide-react";

import { CommentBox } from "@/components/feed/comment-box";
import { PhotoGrid } from "@/components/feed/photo-grid";
import { PostOptions } from "@/components/feed/post-options";
import { Reactions } from "@/components/feed/reactions";
import { Avatar } from "@/components/ui/avatar";
import { When } from "@/components/when";
import type { Member, Post } from "@/lib/models";
import { initials } from "@/lib/utils";

export const commentCount = (post: Post) => `${post.comments.length} ${post.comments.length === 1 ? "comment" : "comments"}`;

/** With `comments`, the newest comment and a box to add one are on the card, as on the feed. */
export function PostCard({ post, me, comments = false }: { post: Post; me: Member; comments?: boolean }) {
  const newest = post.comments.at(-1);
  return (
    <article aria-label={`${post.author.name}’s post`} className="flex flex-col gap-[0.75em] rounded-xl border border-input p-[16px] shadow-xs">
      <div className="flex items-center gap-[0.625em]">
        <Avatar>{initials(post.author.name)}</Avatar>
        <div className="min-w-0 flex-1 leading-[1.35]">
          <Link href={`/members/${post.author.id}`} className="focus-outline rounded-sm font-medium hover:underline">
            {post.author.name}
          </Link>
          <div className="text-sm text-muted-foreground">
            <When at={post.createdAt} />
            {post.editedAt && " · Edited"}
          </div>
        </div>
        {(me.isAdmin || me.id === post.author.id) && <PostOptions postId={post.id} recipes={post.recipes} canEdit={me.id === post.author.id} />}
      </div>

      <PhotoGrid urls={post.photos} by={post.author.name} />
      {post.caption && <p className="wrap-anywhere whitespace-pre-line">{post.caption}</p>}

      {post.recipes.length > 0 && (
        <ul>
          {post.recipes.map((r) => (
            <li key={r.id}>
              <Link
                href={`/recipes/${r.id}`}
                className="focus-outline flex min-h-[48px] items-center gap-[0.5em] rounded-md font-medium text-primary underline decoration-input underline-offset-[3px] hover:decoration-primary"
              >
                <BookIcon aria-hidden className="size-[1em] shrink-0" />
                {r.title}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Reactions postId={post.id} meId={me.id} reactions={post.reactions} />

      {comments && newest && (
        <div>
          <Link href={`/posts/${post.id}`} className="focus-outline inline-flex min-h-[48px] items-center rounded-md font-medium text-muted-foreground hover:text-foreground">
            {commentCount(post)}
          </Link>
          <p>
            <Link href={`/members/${newest.author.id}`} className="focus-outline rounded-sm font-medium hover:underline">
              {newest.author.name}
            </Link>
          </p>
          <p className="line-clamp-4 wrap-anywhere text-muted-foreground">{newest.body}</p>
        </div>
      )}
      {comments && <CommentBox postId={post.id} short />}
    </article>
  );
}
