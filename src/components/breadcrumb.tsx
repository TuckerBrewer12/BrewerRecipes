import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";

export function Breadcrumb({ here }: { here: string }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-[0.35em] text-sm text-muted-foreground">
      <Link href="/recipes" className="focus-outline inline-flex min-h-[48px] min-w-[48px] items-center hover:text-foreground">
        Recipes
      </Link>
      <ChevronRightIcon aria-hidden className="size-[0.9em]" />
      <span>{here}</span>
    </nav>
  );
}
