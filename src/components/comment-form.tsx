"use client";

import { useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CommentForm({
  onSubmit,
  placeholder = "Write a comment…",
  showButton = false,
}: {
  onSubmit: (body: string) => Promise<{ error?: string }>;
  placeholder?: string;
  showButton?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="flex flex-wrap gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const body = ref.current?.value.trim();
        if (!body) return;
        startTransition(async () => {
          const result = await onSubmit(body).catch(() => ({ error: "Couldn’t post that. Try again." }));
          setError(result.error ?? null);
          if (result.error) return; // keep what they wrote
          if (ref.current) ref.current.value = "";
        });
      }}
    >
      <label className="min-w-0 flex-1">
        <span className="sr-only">{placeholder.replace("…", "")}</span>
        <Input ref={ref} placeholder={placeholder} disabled={pending} maxLength={2000} />
      </label>
      {showButton && (
        <Button type="submit" variant="outline" disabled={pending}>
          Post
        </Button>
      )}
      {error && (
        <p role="alert" className="w-full text-base text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
