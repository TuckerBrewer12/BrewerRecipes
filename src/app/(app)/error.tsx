"use client";

import { OctagonAlertIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/status";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Empty icon={OctagonAlertIcon} title="Something went wrong" description="Nothing you saved is lost. Give it another try.">
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </Empty>
  );
}
