"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/recipes", label: "Recipes", match: (p: string) => p.startsWith("/recipes") && !p.startsWith("/recipes/scan") },
  { href: "/recipes/scan", label: "Scan", match: (p: string) => p.startsWith("/recipes/scan") },
];

export function NavLinks({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className={cn("flex gap-6", className)}>
      {LINKS.map((l) => {
        const active = l.match(pathname);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "border-b-3 border-transparent py-2 text-base font-medium transition-colors hover:text-foreground",
              active ? "text-foreground max-sm:border-primary" : "text-muted-foreground",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
