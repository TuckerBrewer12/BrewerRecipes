import Link from "next/link";
import { CameraIcon, PlusIcon } from "lucide-react";

import { AccountMenu } from "@/components/account-menu";
import { NavLinks } from "@/components/nav-links";
import { Button } from "@/components/ui/button";
import type { Member } from "@/lib/models";

const ACTIONS = [
  { href: "/recipes/new", label: "Add recipe", icon: PlusIcon, variant: "outline" },
  { href: "/share", label: "Share a meal", icon: CameraIcon, variant: "default" },
] as const;

export function SiteHeader({ member }: { member: Member }) {
  return (
    <header className="border-b bg-background text-[1.1111rem] print:hidden">
      <div className="flex flex-wrap items-center px-[16px] pt-2.5 lg:gap-x-[2em] lg:gap-y-[0.75em] lg:px-8 lg:py-[0.85em]">
        <Link
          href="/"
          className="focus-outline font-display text-[min(1.3em,28px,7vw)] whitespace-nowrap text-primary lg:text-[1.43em]"
        >
          Family Recipes
        </Link>
        <NavLinks className="max-lg:order-last max-lg:w-full" />
        <div className="ml-auto flex items-center lg:gap-[0.5em]">
          {ACTIONS.map(({ href, label, icon: Icon, variant }) => (
            <Button key={href} asChild variant={variant} className="text-[1.1111rem] max-lg:hidden">
              <Link href={href}>
                <Icon aria-hidden />
                {label}
              </Link>
            </Button>
          ))}
          {ACTIONS.map(({ href, label, icon: Icon }) => (
            <Button key={href} asChild variant="ghost" className="size-[48px] p-0 text-[1.3889rem] lg:hidden">
              <Link href={href} aria-label={label}>
                <Icon aria-hidden />
              </Link>
            </Button>
          ))}
          <AccountMenu key={String(member.largeText)} member={member} />
        </div>
      </div>
    </header>
  );
}
