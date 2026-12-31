import Link from "next/link";
import { CameraIcon, PlusIcon } from "lucide-react";

import { AccountMenu } from "@/components/account-menu";
import { NavLinks } from "@/components/nav-links";
import { Button } from "@/components/ui/button";
import type { Member } from "@/lib/models";

export function SiteHeader({ member }: { member: Member }) {
  return (
    <header className="border-b bg-background print:hidden">
      <div className="mx-auto flex max-w-[58rem] flex-wrap items-center gap-x-1 sm:gap-x-8 gap-y-1 px-[16px] pt-2.5 sm:px-6 sm:py-2.5">
        <Link href="/recipes" className="font-display text-[min(1.43rem,28px)] whitespace-nowrap text-primary">
          Family Recipes
        </Link>
        <NavLinks className="order-last w-full sm:order-none sm:w-auto" />
        <div className="ml-auto flex items-center sm:gap-2">
          <Button asChild variant="outline" className="hidden sm:inline-flex">
            <Link href="/recipes/new">
              <PlusIcon />
              Add recipe
            </Link>
          </Button>
          <Button asChild variant="ghost" size="icon" className="size-[48px] sm:hidden">
            <Link href="/recipes/new" aria-label="Add recipe">
              <PlusIcon />
            </Link>
          </Button>
          <Button asChild className="hidden sm:inline-flex">
            <Link href="/recipes/scan">
              <CameraIcon />
              Scan recipes
            </Link>
          </Button>
          <Button asChild variant="ghost" size="icon" className="size-[48px] sm:hidden">
            <Link href="/recipes/scan" aria-label="Scan recipes">
              <CameraIcon />
            </Link>
          </Button>
          <AccountMenu member={member} />
        </div>
      </div>
    </header>
  );
}
