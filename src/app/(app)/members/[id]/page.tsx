import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookIcon, BookOpenIcon, CameraIcon } from "lucide-react";
import { cache } from "react";

import { CookList } from "@/components/cook-log/cook-list";
import { ProfileTabs } from "@/components/cook-log/profile-tabs";
import { PostCard } from "@/components/feed/post-card";
import { RecipeCard } from "@/components/recipe/recipe-card";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/status";
import { getCookLog, getProfile, type Profile } from "@/lib/cook-log";
import { getPostsBy } from "@/lib/feed";
import type { Member } from "@/lib/models";
import { findRecipes } from "@/lib/recipe/find";
import { howMany, LONGEST } from "@/lib/show-more";
import { requireMember } from "@/lib/sign-in/current-member";
import { initials } from "@/lib/utils";

const load = cache(getProfile);
const PAGE = { cooks: 30, recipes: 30, posts: 10 };

export async function generateMetadata({ params }: PageProps<"/members/[id]">): Promise<Metadata> {
  await requireMember();
  return { title: (await load((await params).id))?.name ?? "Profile" };
}

const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

export default async function ProfilePage(props: PageProps<"/members/[id]">) {
  const me = await requireMember();
  const profile = await load((await props.params).id);
  if (!profile) notFound();
  const params = await props.searchParams;
  const tab = params.tab === "recipes" || params.tab === "posts" ? params.tab : "cooks";
  const count = howMany(params.show, PAGE[tab]);
  const { content, more } = await TABS[tab](profile, me, count);

  return (
    <div className="mx-auto flex max-w-[712px] flex-col gap-[1.25em]">
      <div className="flex items-center gap-[0.9em]">
        <Avatar className="size-[4rem] text-2xl">{initials(profile.name)}</Avatar>
        <div className="min-w-0">
          <h1 className="text-2xl leading-[1.2] font-semibold tracking-[-0.015em] wrap-anywhere">{profile.name}</h1>
          <p className="mt-[0.2em] text-sm text-muted-foreground">
            <span className="whitespace-nowrap">{many(profile.recipes, "recipe", "recipes")} added</span> ·{" "}
            <span className="whitespace-nowrap">{many(profile.cooks, "cook", "cooks")} logged</span> ·{" "}
            <span className="whitespace-nowrap">{many(profile.posts, "post", "posts")}</span>
          </p>
        </div>
      </div>
      <ProfileTabs memberId={profile.id} tab={tab}>
        {content}
        {more && count < LONGEST && (
          <Button asChild variant="outline" className="mt-[1.25em] w-full">
            <Link href={`/members/${profile.id}?tab=${tab}&show=${count + PAGE[tab]}`} scroll={false}>
              Show more
            </Link>
          </Button>
        )}
      </ProfileTabs>
    </div>
  );
}

type Tab = (profile: Profile, me: Member, count: number) => Promise<{ content: React.ReactNode; more: boolean }>;

const TABS: Record<keyof typeof PAGE, Tab> = {
  async cooks(profile, me, count) {
    const { cooks, more } = await getCookLog(count, profile.id);
    if (cooks.length) return { content: <CookList cooks={cooks} />, more };
    const mine = profile.id === me.id;
    return {
      more,
      content: (
        <Nothing
          icon={BookIcon}
          title="No cooks yet"
          description={mine ? "Press “I made this” on a recipe, or share a meal, and it will show up here." : `What ${profile.name} makes will show up here.`}
          action={mine && { href: "/recipes", label: "Browse recipes" }}
        />
      ),
    };
  },

  async recipes(profile, me, count) {
    const { recipes, total } = await findRecipes({ uploader: profile.id }, { limit: count });
    if (recipes.length) {
      const content = (
        <ul className="grid sm:grid-cols-2 sm:gap-x-[1.75em] sm:gap-y-[2.25em]">
          {recipes.map((r) => (
            <li key={r.id} className="max-sm:border-b">
              <RecipeCard recipe={r} />
            </li>
          ))}
        </ul>
      );
      return { content, more: total > recipes.length };
    }
    const mine = profile.id === me.id;
    return {
      more: false,
      content: (
        <Nothing
          icon={BookOpenIcon}
          title="No recipes yet"
          description={`Recipes ${mine ? "you add" : `${profile.name} adds`} will show up here.`}
          action={mine && { href: "/recipes/new", label: "Add recipe" }}
        />
      ),
    };
  },

  async posts(profile, me, count) {
    const { posts, more } = await getPostsBy(profile.id, count);
    if (posts.length) {
      const content = (
        <div className="flex flex-col gap-[1.25em]">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} me={me} comments />
          ))}
        </div>
      );
      return { content, more };
    }
    const mine = profile.id === me.id;
    return {
      more,
      content: (
        <Nothing
          icon={CameraIcon}
          title="Nothing shared yet"
          description={`Meals ${mine ? "you share" : `${profile.name} shares`} will show up here.`}
          action={mine && { href: "/share", label: "Share a meal" }}
        />
      ),
    };
  },
};

function Nothing({ action, ...props }: Omit<React.ComponentProps<typeof Empty>, "children"> & { action: false | { href: string; label: string } }) {
  return (
    <div className="py-[2em]">
      <Empty {...props}>
        {action && (
          <Button asChild className="max-sm:w-full">
            <Link href={action.href}>{action.label}</Link>
          </Button>
        )}
      </Empty>
    </div>
  );
}
