import { SiteHeader } from "@/components/site-header";
import { requireMember } from "@/lib/sign-in/current-member";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const member = await requireMember();
  return (
    <>
      <SiteHeader member={member} />
      <main className="mx-auto max-w-[1090px] px-[16px] py-8 sm:px-6">{children}</main>
    </>
  );
}
