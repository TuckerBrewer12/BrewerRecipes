import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRightIcon } from "lucide-react";

import { CommentBox } from "@/components/feed/comment-box";
import { CommentItem } from "@/components/feed/comment-item";
import { commentCount, PostCard } from "@/components/feed/post-card";
import { getPost } from "@/lib/feed";
import { requireMember } from "@/lib/sign-in/current-member";

const readPost = cache(getPost);

export async function generateMetadata({ params }: PageProps<"/posts/[id]">): Promise<Metadata> {
  await requireMember();
  const post = await readPost((await params).id);
  return { title: post ? `${post.author.name}’s post` : undefined };
}

export default async function PostPage({ params }: PageProps<"/posts/[id]">) {
  const me = await requireMember();
  const post = await readPost((await params).id);
  if (!post) notFound();

  return (
    <div className="mx-auto -mt-4 flex max-w-[632px] flex-col gap-[1.25em]">
      <nav aria-label="Breadcrumb" className="flex items-center gap-[0.35em] text-sm text-muted-foreground">
        <Link href="/" className="focus-outline inline-flex min-h-[48px] min-w-[48px] items-center hover:text-foreground">
          Feed
        </Link>
        <ChevronRightIcon aria-hidden className="size-[0.9em]" />
        <span>{post.author.name}’s post</span>
      </nav>
      <h1 className="sr-only">{post.author.name}’s post</h1>
      <PostCard post={post} me={me} />
      <section>
        <h2 className="mb-[0.25em] text-lg leading-[1.3] font-semibold">{commentCount(post)}</h2>
        <ul>
          {post.comments.map((c) => (
            <CommentItem key={c.id} comment={c} canDelete={me.isAdmin || me.id === c.author.id} />
          ))}
        </ul>
        <div className="mt-[0.75em]">
          <CommentBox postId={post.id} />
        </div>
      </section>
    </div>
  );
}
