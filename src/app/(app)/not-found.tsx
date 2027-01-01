import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="page">
      <h1 className="text-4xl font-bold">Couldn’t find that</h1>
      <p className="text-base text-muted-foreground">It may have been deleted, or the link is wrong.</p>
      <Button asChild>
        <Link href="/recipes">Back to recipes</Link>
      </Button>
    </main>
  );
}
