"use client";

import NextImage, { type ImageProps } from "next/image";
import { useState } from "react";
import { mediaLoader, storageKey } from "@/lib/media-loader";

/**
 * next/image, except:
 * - photos uploaded to our storage are resized by the API (see media-loader), because the originals
 *   are 2–4 MB each; if a small copy can't load, the original is shown;
 * - files we already compressed to WebP, SVGs and other absolute URLs skip the /_next/image
 *   optimizer. On Vercel every optimized source image counts against the plan's quota, and once
 *   it runs out new images fail with 402.
 */
export default function Image(props: ImageProps) {
  const src = typeof props.src === "string" ? props.src : undefined;
  const [failedSrc, setFailedSrc] = useState<string>();

  if (src && !props.unoptimized && storageKey(src) && failedSrc !== src) {
    return (
      <NextImage
        {...props}
        loader={mediaLoader}
        onError={(event) => {
          setFailedSrc(src);
          props.onError?.(event);
        }}
      />
    );
  }

  const preOptimized = !!src && /\.(webp|svg)$|^https?:\/\//.test(src);
  return <NextImage {...props} unoptimized={props.unoptimized ?? preOptimized} />;
}
