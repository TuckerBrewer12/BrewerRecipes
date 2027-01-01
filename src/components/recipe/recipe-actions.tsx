"use client";

import { useTransition } from "react";
import { ALargeSmallIcon, CopyIcon, PrinterIcon } from "lucide-react";

import { setLargeText } from "@/app/actions/account";
import { copyRecipe } from "@/app/actions/recipes";
import { RowText } from "@/components/back";
import { Button } from "@/components/ui/button";

export function BiggerLetters({ on }: { on: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button type="button" variant="row" disabled={pending} onClick={() => startTransition(() => setLargeText(!on))}>
      <ALargeSmallIcon />
      <RowText>{on ? "Regular letters" : "Bigger letters"}</RowText>
    </Button>
  );
}

export function PrintAndCopy({ recipeId }: { recipeId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <>
      <Button type="button" variant="row" onClick={() => window.print()}>
        <PrinterIcon />
        <RowText>Print</RowText>
      </Button>
      <Button type="button" variant="row" disabled={pending} onClick={() => startTransition(() => copyRecipe(recipeId))}>
        <CopyIcon />
        <RowText more="Yours to change. This one stays as it is.">Make my own copy</RowText>
      </Button>
    </>
  );
}
