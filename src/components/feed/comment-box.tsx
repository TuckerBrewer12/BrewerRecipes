"use client";

import { useState, useTransition } from "react";

import { commentOnPost, commentOnRecipe } from "@/app/actions/posts";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

/** For a post or a recipe. `short` is the one-line box on the feed, where the button appears once something is typed. */
export function CommentBox({ postId, recipeId, short = false }: ({ postId: string; recipeId?: undefined } | { postId?: undefined; recipeId: string }) & { short?: boolean }) {
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  const [sending, startTransition] = useTransition();
  const empty = !text.trim();

  const send = () =>
    startTransition(async () => {
      const done = await (postId ? commentOnPost(postId, text) : commentOnRecipe(recipeId!, text)).catch(() => ({ ok: false }));
      setFailed(!done.ok);
      if (done.ok) setText("");
    });

  const box = {
    value: text,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setText(e.target.value),
    placeholder: "Write a comment…",
    maxLength: 2000,
    readOnly: sending,
    autoComplete: "off",
  };

  return (
    <form
      className="flex flex-col gap-[0.5em]"
      onSubmit={(e) => {
        e.preventDefault();
        if (!empty && !sending) send();
      }}
    >
      <Field label="Write a comment" hideLabel error={failed && "Your comment didn’t post. It’s still here, so try again."}>
        {short ? <Input enterKeyHint="send" {...box} /> : <Textarea rows={2} {...box} />}
      </Field>
      {(!short || !empty) && (
        <Button type="submit" disabled={empty || sending} className="sm:self-end">
          {sending ? "Posting" : "Post comment"}
        </Button>
      )}
    </form>
  );
}
