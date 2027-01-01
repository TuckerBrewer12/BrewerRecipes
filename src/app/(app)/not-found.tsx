import Link from "next/link";
import { SearchXIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/status";

export default function NotFound() {
  return (
    <Empty icon={SearchXIcon} title="Couldn’t find that" description="It may have been deleted, or the link is wrong.">
      <Button asChild variant="outline">
        <Link href="/">Back to the start</Link>
      </Button>
    </Empty>
  );
}
