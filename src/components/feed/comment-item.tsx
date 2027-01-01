"use client";

import Link from "next/link";
import { useState } from "react";

import { deleteComment } from "@/app/actions/posts";
import { DeleteDialog } from "@/components/feed/delete-dialog";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { When } from "@/components/when";
import type { Comment } from "@/lib/models";
import { initials } from "@/lib/utils";

export function CommentItem({ comment, canDelete }: { comment: Comment; canDelete: boolean }) {
  const [asking, setAsking] = useState(false);
  return (
    <li className="flex gap-[0.625em] py-[0.6em]">
      <Avatar>{initials(comment.author.name)}</Avatar>
      <div className="min-w-0 flex-1">
        <Link href={`/members/${comment.author.id}`} className="focus-outline rounded-sm font-medium hover:underline">
          {comment.author.name}
        </Link>{" "}
        <span className="text-muted-foreground">
          · <When at={comment.createdAt} />
        </span>
        <p className="wrap-anywhere whitespace-pre-line">{comment.body}</p>
      </div>
      {canDelete && (
        <>
          <Button variant="ghost" className="-mr-[0.5em] px-[0.5em]" aria-label={`Delete ${comment.author.name}’s comment`} onClick={() => setAsking(true)}>
            Delete
          </Button>
          <DeleteDialog
            open={asking}
            onOpenChange={setAsking}
            what="comment"
            description="It will be gone for good."
            onDelete={() => deleteComment(comment.id)}
          />
        </>
      )}
    </li>
  );
}
