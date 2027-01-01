import Link from "next/link";
import { CameraIcon } from "lucide-react";

import { PostCard } from "@/components/feed/post-card";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/status";
import { When } from "@/components/when";
import { cookedThisWeek, getFeed, recentRecipes } from "@/lib/feed";
import { requireMember } from "@/lib/sign-in/current-member";

const PAGE = 10;
const MOST = 200;

const title = "text-2xl font-semibold tracking-[-0.015em] max-lg:sr-only";
const recipeLink = "focus-outline rounded-sm font-medium underline underline-offset-[3px] hover:text-primary";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const me = await requireMember();
  const asked = Math.floor(Number((await searchParams).show));
  const count = Math.min(Math.max(asked || PAGE, PAGE), MOST);
  const [{ posts, more }, recent, cooked] = await Promise.all([getFeed(count), recentRecipes(4), cookedThisWeek(5)]);

  if (posts.length === 0) {
    return (
      <div className="mx-auto max-w-[712px]">
        <h1 className={title}>Feed</h1>
        <div className="py-[3em]">
          <Empty icon={CameraIcon} title="Nothing shared yet" description="Post a photo of something you cooked, and the whole family will see it here.">
            <Button asChild className="max-sm:w-full sm:order-last">
              <Link href="/share">
                <CameraIcon aria-hidden />
                Share a meal
              </Link>
            </Button>
            <Button asChild variant="outline" className="max-sm:w-full">
              <Link href="/recipes">Browse recipes</Link>
            </Button>
          </Empty>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-[3.5em]">
      <div className="mx-auto flex max-w-[680px] min-w-0 flex-1 flex-col gap-[1.25em] lg:mx-0 lg:flex-[999_1_560px] lg:gap-[1.5em]">
        <h1 className={title}>Feed</h1>
        {posts.map((post) => (
          <PostCard key={post.id} post={post} me={me} comments />
        ))}
        {more && count < MOST && (
          <Button asChild variant="outline">
            <Link href={`/?show=${count + PAGE}`} scroll={false}>
              Show older posts
            </Link>
          </Button>
        )}
      </div>

      <aside className="flex min-w-0 flex-[1_1_260px] flex-col gap-[2.25em] max-lg:hidden">
        {recent.length > 0 && (
          <section>
            <h2 className="mb-[0.4em] text-lg leading-[1.3] font-semibold">Recently added</h2>
            <ul>
              {recent.map((r) => (
                <li key={r.id}>
                  <Link href={`/recipes/${r.id}`} className="focus-outline block rounded-md py-[0.6em] leading-[1.4] hover:text-primary">
                    <span className="block font-medium">{r.title}</span>
                    {r.owner && <span className="block text-sm text-muted-foreground">{r.owner.name}</span>}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/recipes" className={`${recipeLink} inline-flex min-h-[48px] items-center`}>
              All recipes
            </Link>
          </section>
        )}
        {cooked.length > 0 && (
          <section>
            <h2 className="mb-[0.4em] text-lg leading-[1.3] font-semibold">Cooked this week</h2>
            <ul>
              {cooked.map((c) => (
                <li key={c.id} className="py-[0.6em] leading-[1.45]">
                  {c.member.name} made{" "}
                  <Link href={`/recipes/${c.recipe.id}`} className={recipeLink}>
                    {c.recipe.title}
                  </Link>
                  <div className="text-sm text-muted-foreground">
                    <When at={c.cookedOn} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  );
}
