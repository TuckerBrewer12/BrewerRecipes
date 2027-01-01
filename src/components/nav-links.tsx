"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Feed", also: ["/posts/", "/share"] },
  { href: "/recipes", label: "Recipes", also: ["/recipes/"] },
  { href: "/cook-log", label: "Cook log", also: ["/members/"] },
];

export function NavLinks({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className={cn("flex gap-[min(1.5em,30px)]", className)}>
      {LINKS.map(({ href, label, also }) => {
        const active = pathname === href || also.some((start) => pathname.startsWith(start));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "focus-outline flex min-h-[48px] items-center border-y-3 border-transparent font-medium whitespace-nowrap hover:text-foreground",
              active ? "text-foreground max-lg:border-b-primary" : "text-muted-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
