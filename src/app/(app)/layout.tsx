import { SiteHeader } from "@/components/site-header";
import { wantsLargeText } from "@/lib/large-text-server";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader largeText={await wantsLargeText()} />
      <main className="mx-auto max-w-[1090px] px-[16px] py-8 sm:px-6">{children}</main>
    </>
  );
}
