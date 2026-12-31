import * as React from "react";
import { CircleCheckIcon, InfoIcon, OctagonAlertIcon, TriangleAlertIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const KINDS = {
  info: { icon: InfoIcon, fill: "bg-info-fill", ink: "text-primary" },
  success: { icon: CircleCheckIcon, fill: "bg-success-fill", ink: "text-success" },
  warning: { icon: TriangleAlertIcon, fill: "bg-warning-fill", ink: "text-warning-strong" },
  error: { icon: OctagonAlertIcon, fill: "bg-error-fill", ink: "text-destructive" },
};

function Alert({
  kind = "info",
  title,
  className,
  children,
}: {
  kind?: keyof typeof KINDS;
  title: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  const { icon: Icon, fill, ink } = KINDS[kind];
  return (
    <div role={kind === "error" ? "alert" : "status"} className={cn("flex w-full items-start gap-3 rounded-xl p-4", fill, className)}>
      <Icon aria-hidden className={cn("mt-0.5 size-5 shrink-0", ink)} />
      <div className="min-w-0">
        <p className={cn("font-semibold", ink)}>{title}</p>
        {children}
      </div>
    </div>
  );
}

export { Alert };
