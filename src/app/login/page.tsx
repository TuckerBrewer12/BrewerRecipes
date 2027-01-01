import type { Metadata } from "next";

import { redirect } from "next/navigation";

import { getCurrentMember } from "@/lib/auth";

import { CookingPotIcon } from "lucide-react";

import { Heading } from "@/components/back";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getCurrentMember()) redirect("/");
  return (
    <main className="page justify-center gap-6">
      <div className="flex h-44 items-center justify-center rounded-[24px] bg-primary text-primary-foreground">
        <CookingPotIcon aria-hidden className="size-24 stroke-[1.5]" />
      </div>
      <Heading sub="Sign in with your phone number.">Family recipes</Heading>
      <LoginForm />
    </main>
  );
}
