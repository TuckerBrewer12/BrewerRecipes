"use client";

import { useState } from "react";
import { PlusIcon, XIcon } from "lucide-react";

import { RowText } from "@/components/back";
import { Photo } from "@/components/photo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";

export function CardPhotos({ title, urls }: { title: string; urls: string[] }) {
  const [big, setBig] = useState<number | null>(null);
  const name = (i: number) => (urls.length === 1 ? "" : urls.length === 2 ? (i ? "Back" : "Front") : `Page ${i + 1}`);
  return (
    <>
      {urls.map((url, i) => (
        <div key={url} className="flex flex-col gap-4">
          {name(i) && <h2 className="text-xl font-bold">{name(i)}</h2>}
          <Photo src={url} alt={`${title}, as written. ${name(i)}`} className="w-full rounded-[24px] border object-contain" eager />
          <Button type="button" variant="row" onClick={() => setBig(i)}>
            <PlusIcon />
            <RowText more="Or pinch with two fingers">Make it bigger</RowText>
          </Button>
        </div>
      ))}
      <Dialog open={big != null} onOpenChange={(o) => !o && setBig(null)}>
        <DialogContent aria-describedby={undefined} showCloseButton={false} className="h-dvh max-h-none max-w-none overflow-auto rounded-none border-0 p-0 sm:max-w-none">
          <DialogTitle className="sr-only">{title}, as written</DialogTitle>
          <DialogClose asChild>
            <Button type="button" variant="white" className="fixed top-4 left-4 z-10">
              <XIcon />
              Close
            </Button>
          </DialogClose>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {big != null && <img src={urls[big]} alt={`${title}, as written`} className="w-[220%] max-w-none sm:w-[140%]" />}
        </DialogContent>
      </Dialog>
    </>
  );
}
