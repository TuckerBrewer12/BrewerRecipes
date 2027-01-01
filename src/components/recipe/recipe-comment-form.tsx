"use client";

import { useState, useTransition } from "react";
import { Trash2Icon } from "lucide-react";

import { addRecipeComment, deleteComment } from "@/app/actions/recipes";
import { Sure } from "@/components/sure";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function WriteComment({ recipeId }: { recipeId: string }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        startTransition(async () => {
          const r = await addRecipeComment(recipeId, text).catch(() => ({ error: "We could not reach the app. What you wrote is still here." }));
          setError(r.error);
          if (!r.error) setText("");
        });
      }}
    >
      <Label htmlFor="comment">Write your own</Label>
      <Textarea id="comment" value={text} onChange={(e) => setText(e.target.value)} placeholder="What should the family know?" maxLength={2000} required />
      {error && <Alert kind="error" title="Not posted yet">{error}</Alert>}
      <Button type="submit" disabled={pending}>
        {pending ? "Posting…" : "Post it"}
      </Button>
    </form>
  );
}

export function DeleteComment({ recipeId, commentId }: { recipeId: string; commentId: string }) {
  return (
    <Sure title="Delete your comment?" text="It goes away for everyone." yes="Delete it" no="Keep it" onYes={() => deleteComment(recipeId, commentId)}>
      <Button type="button" variant="outline" className="mt-2 self-start">
        <Trash2Icon />
        Delete mine
      </Button>
    </Sure>
  );
}
