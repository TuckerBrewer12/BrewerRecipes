import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

export function Back({ href, children = "Back", white }: { href: string; children?: React.ReactNode; white?: boolean }) {
  return (
    <Button asChild variant={white ? "white" : "outline"} className="self-start pl-4 print:hidden">
      <Link href={href}>
        <ChevronLeftIcon />
        {children}
      </Link>
    </Button>
  );
}

/** A wide button that opens another page. */
export function RowLink({ href, icon, children, more }: { href: string; icon?: React.ReactNode; children: React.ReactNode; more?: React.ReactNode }) {
  return (
    <Button asChild variant="row">
      <Link href={href}>
        {icon}
        <RowText more={more}>{children}</RowText>
      </Link>
    </Button>
  );
}

export function RowText({ children, more }: { children: React.ReactNode; more?: React.ReactNode }) {
  return (
    <>
      <span className="min-w-0 flex-1">
        {children}
        {more && <span className="mt-1 block font-normal text-muted-foreground">{more}</span>}
      </span>
      <ChevronRightIcon className="size-6" />
    </>
  );
}

export function Heading({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-4xl font-bold tracking-[-0.02em]">{children}</h1>
      {sub && <p className="text-muted-foreground">{sub}</p>}
    </div>
  );
}
