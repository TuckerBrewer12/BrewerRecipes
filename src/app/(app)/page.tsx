import { BookOpenIcon } from "lucide-react";

import { Empty } from "@/components/ui/status";

export default function HomePage() {
  return <Empty icon={BookOpenIcon} title="Nothing here yet" description="The family’s recipes and meals will show up here." />;
}
