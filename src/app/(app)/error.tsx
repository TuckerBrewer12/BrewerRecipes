"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-20 text-center">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="text-base text-muted-foreground">Nothing you saved is lost. Give it another try.</p>
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </main>
  );
}
