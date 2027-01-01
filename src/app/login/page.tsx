import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SignInForm } from "@/app/login/sign-in-form";
import { getCurrentMember } from "@/lib/sign-in/current-member";
import { nextPage } from "@/lib/sign-in/next-page";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const next = nextPage((await searchParams).next);
  if (await getCurrentMember()) redirect(next);
  return (
    <main className="flex min-h-dvh items-center justify-center px-[16px] py-12">
      <div className="w-full max-w-[24em] text-center">
        <h1 className="font-display text-[min(2.5rem,46px,12vw)] leading-[1.15] whitespace-nowrap text-primary sm:text-4xl">
          Family Recipes
        </h1>
        <p className="mt-2 text-muted-foreground">Sign in with your phone number.</p>
        <SignInForm next={next} />
      </div>
    </main>
  );
}
