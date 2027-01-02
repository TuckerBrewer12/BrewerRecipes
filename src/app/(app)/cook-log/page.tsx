import type { Metadata } from "next";
import Link from "next/link";
import { BookIcon, CameraIcon } from "lucide-react";

import { CookList } from "@/components/cook-log/cook-list";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/status";
import { getCookLog } from "@/lib/cook-log";
import { howMany, LONGEST } from "@/lib/show-more";
import { requireMember } from "@/lib/sign-in/current-member";

export const metadata: Metadata = { title: "Cook log" };

const PAGE = 30;

export default async function CookLogPage({ searchParams }: PageProps<"/cook-log">) {
  await requireMember();
  const count = howMany((await searchParams).show, PAGE);
  const { cooks, more } = await getCookLog(count);

  return (
    <div className="mx-auto flex max-w-[712px] flex-col gap-[1.25em]">
      <h1 className="text-2xl font-semibold tracking-[-0.015em]">Cook log</h1>
      {cooks.length > 0 ? (
        <CookList cooks={cooks} who />
      ) : (
        <div className="py-[3em]">
          <Empty icon={BookIcon} title="No cooks yet">
            <Button asChild className="max-sm:w-full sm:order-last">
              <Link href="/recipes">Browse recipes</Link>
            </Button>
            <Button asChild variant="outline" className="max-sm:w-full">
              <Link href="/share">
                <CameraIcon aria-hidden />
                Share a meal
              </Link>
            </Button>
          </Empty>
        </div>
      )}
      {more && count < LONGEST && (
        <Button asChild variant="outline" className="sm:self-center">
          <Link href={`/cook-log?show=${count + PAGE}`} scroll={false}>
            Show older cooks
          </Link>
        </Button>
      )}
    </div>
  );
}
