"use client";

import { useState } from "react";
import { UserIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSwitch,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { showLargeText } from "@/lib/large-text";
import { initials } from "@/lib/utils";

export function AccountMenu({ name, largeText }: { name?: string; largeText: boolean }) {
  const [large, setLarge] = useState(largeText);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className="focus-outline ml-[0.25em] flex size-[48px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted text-sm font-medium"
      >
        {name ? initials(name) : <UserIcon aria-hidden className="size-[1.3em]" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuSwitch
          checked={large}
          onCheckedChange={(on) => {
            setLarge(on);
            showLargeText(on);
          }}
        >
          Large text
        </DropdownMenuSwitch>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
