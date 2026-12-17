"use client";

import Image from "@/components/ui/image";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { ImageAsset } from "@/types";

export function ProductGallery({ images }: { images: ImageAsset[] }) {
  const [active, setActive] = useState(0);

  return (
    <div className="flex min-w-0 flex-col-reverse gap-3 md:flex-row">
      <ul className="flex gap-3 md:flex-col" aria-label="Product images">
        {images.map((img, i) => (
          <li key={img.url + i}>
            <button
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === active}
              className={cn(
                "relative block aspect-[3/4] w-16 overflow-hidden rounded-md border-2 md:w-20",
                i === active ? "border-ink" : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <Image src={img.url} alt="" fill sizes="80px" className="object-cover object-top" />
            </button>
          </li>
        ))}
      </ul>
      {/* Every photo is stacked and loaded up front; switching only crossfades, so nothing flashes. */}
      <div className="relative aspect-[3/4] min-w-0 flex-1 overflow-hidden rounded-card bg-subtle">
        {images.map((img, i) => (
          <Image
            key={img.url + i}
            src={img.url}
            alt={i === active ? img.alt : ""}
            aria-hidden={i !== active}
            fill
            priority={i === 0}
            loading={i === 0 ? undefined : "eager"}
            sizes="(min-width: 1024px) 45vw, 100vw"
            className={cn(
              "object-cover object-top transition-[opacity,transform] duration-500 ease-out-soft motion-reduce:transition-none",
              i === active ? "scale-100 opacity-100" : "scale-[1.03] opacity-0",
            )}
          />
        ))}
      </div>
    </div>
  );
}
