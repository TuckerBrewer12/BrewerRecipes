"use client";

import Link from "next/link";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const PROFILE_TABS = { cooks: "Cook log", recipes: "Recipes", posts: "Posts" };
export type ProfileTab = keyof typeof PROFILE_TABS;

/** Each tab is a link, so only the open one is loaded and Back works. */
export function ProfileTabs({ memberId, tab, children }: { memberId: string; tab: ProfileTab; children: React.ReactNode }) {
  return (
    <Tabs value={tab} activationMode="manual">
      <TabsList aria-label="Profile" className="flex">
        {Object.entries(PROFILE_TABS).map(([value, label]) => (
          <TabsTrigger key={value} value={value} asChild className="flex items-center justify-center px-[0.6em]">
            <Link href={`/members/${memberId}${value === "cooks" ? "" : `?tab=${value}`}`} scroll={false}>
              {label}
            </Link>
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value={tab} className="mt-[1.25em] outline-none">
        {children}
      </TabsContent>
    </Tabs>
  );
}
