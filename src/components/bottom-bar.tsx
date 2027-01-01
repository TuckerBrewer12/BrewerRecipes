"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CirclePlusIcon, HeartIcon, HouseIcon, SettingsIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const ADD = /^\/(add|recipes\/(new|scan)|recipes\/[^/]+\/edit)/;
const TABS = [
  { href: "/recipes", label: "Home", Icon: HouseIcon, on: (p: string) => /^\/(recipes|find)/.test(p) && !ADD.test(p) },
  { href: "/add", label: "Add", Icon: CirclePlusIcon, on: (p: string) => ADD.test(p) },
  { href: "/saved", label: "Saved", Icon: HeartIcon, on: (p: string) => p.startsWith("/saved") },
  { href: "/settings", label: "Settings", Icon: SettingsIcon, on: (p: string) => /^\/(settings|admin)/.test(p) },
];

export function BottomBar() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="sticky bottom-0 z-40 border-t bg-background pb-[max(12px,env(safe-area-inset-bottom))] print:hidden">
      <div className="mx-auto flex max-w-[600px] justify-between px-4 pt-3">
        {TABS.map(({ href, label, Icon, on }) => {
          const active = on(path);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("flex min-w-16 flex-col items-center gap-1 rounded-md px-2 text-sm font-semibold", active ? "font-bold text-primary" : "text-muted-foreground")}>
              <Icon aria-hidden className={cn("size-9 stroke-[1.8]", active && label !== "Add" && label !== "Settings" && "fill-current")} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
