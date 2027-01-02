"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { PencilIcon, Trash2Icon } from "lucide-react";

import { deletePost } from "@/app/actions/posts";
import { DeleteDialog } from "@/components/feed/delete-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function PostOptions({ postId, canEdit }: { postId: string; canEdit: boolean }) {
  const [asking, setAsking] = useState(false);
  const router = useRouter();
  const onItsPage = usePathname() === `/posts/${postId}`;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="-mr-[0.5em] px-[0.5em]">
            Options
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-[14em]">
          {canEdit && (
            <DropdownMenuItem asChild>
              <Link href={`/posts/${postId}/edit`}>
                <PencilIcon aria-hidden />
                Edit post
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem destructive onSelect={() => setAsking(true)}>
            <Trash2Icon aria-hidden />
            Delete post
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteDialog
        open={asking}
        onOpenChange={setAsking}
        what="post"
        onDelete={() => deletePost(postId)}
        onDeleted={() => (onItsPage ? router.replace("/") : router.refresh())}
      />
    </>
  );
}
