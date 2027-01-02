"use client";

import Link from "next/link";
import { startTransition, useState } from "react";
import { LogOutIcon, ShieldIcon, UserIcon } from "lucide-react";

import { saveLargeText, signOut } from "@/app/actions/account";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSwitch,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { showLargeText } from "@/lib/large-text";
import type { Member } from "@/lib/models";
import { formatPhone } from "@/lib/sign-in/phone";
import { initials } from "@/lib/utils";

export function AccountMenu({ member }: { member: Member }) {
  const [large, setLarge] = useState(member.largeText);

  function show(on: boolean) {
    setLarge(on);
    showLargeText(on);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className="focus-outline ml-[0.25em] flex size-[48px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted text-sm font-medium"
      >
        {initials(member.name)}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <div className="flex items-center gap-[0.625em] px-[0.75em] pt-[0.5em] pb-[0.75em]">
          <Avatar>{initials(member.name)}</Avatar>
          <div className="min-w-0 leading-[1.35]">
            <p className="font-medium break-words">{member.name}</p>
            <p className="text-sm text-muted-foreground">{formatPhone(member.phone)}</p>
          </div>
        </div>
        <DropdownMenuSeparator className="mt-0" />
        <DropdownMenuSwitch
          checked={large}
          onCheckedChange={(on) => {
            show(on);
            startTransition(async () => {
              const { saved } = await saveLargeText(on).catch(() => ({ saved: false }));
              if (!saved) show(!on);
            });
          }}
        >
          Large text
        </DropdownMenuSwitch>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={`/members/${member.id}`}>
            <UserIcon aria-hidden />
            Your profile
          </Link>
        </DropdownMenuItem>
        {member.isAdmin && (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <ShieldIcon aria-hidden />
              Admin
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => startTransition(() => signOut())}>
          <LogOutIcon aria-hidden />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
