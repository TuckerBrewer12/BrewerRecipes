import { BottomBar } from "@/components/bottom-bar";
import { requireMember } from "@/lib/auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireMember();
  return (
    <div className="flex min-h-svh flex-col">
      <div className="flex-1">{children}</div>
      <BottomBar />
    </div>
  );
}
