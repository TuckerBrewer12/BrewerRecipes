"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

/** Photo links change every time the page refreshes. Keeping the first one saves loading the photo again. */
function Photo({ src, ...props }: { src: string; alt: string; className: string }) {
  const [shown, setShown] = useState(src);
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  return <img src={shown} loading="lazy" onError={() => setShown(src)} {...props} />;
}

export function PhotoGrid({ urls, by }: { urls: string[]; by: string }) {
  if (urls.length === 0) return null;
  const odd = urls.length % 2 === 1;
  return (
    <div className="grid grid-cols-2 gap-[0.375em] lg:gap-[0.5em]">
      {urls.map((url, i) => (
        <Photo
          key={url.split("?")[0]}
          src={url}
          alt={urls.length === 1 ? `Photo from ${by}` : `Photo ${i + 1} from ${by}`}
          className={cn("w-full rounded-md bg-muted object-cover", odd && i === 0 ? "col-span-2 aspect-video" : "aspect-4/3")}
        />
      ))}
    </div>
  );
}
