"use client";

import { OctagonAlertIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/status";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <main className="px-[16px] py-12">
      <Empty icon={OctagonAlertIcon} title="Something went wrong" description="Nothing you saved is lost. Give it another try.">
        <Button type="button" onClick={retry}>
          Try again
        </Button>
      </Empty>
    </main>
  );
}
