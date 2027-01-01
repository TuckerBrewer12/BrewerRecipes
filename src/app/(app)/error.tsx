"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="page">
      <h1 className="text-4xl font-bold">Something went wrong</h1>
      <p className="text-base text-muted-foreground">Nothing you saved is lost. Give it another try.</p>
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </main>
  );
}
