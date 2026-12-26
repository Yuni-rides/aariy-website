import type { ImageLoader } from "next/image";
import { storeEnv } from "@/config/env";

/** Same-site path that next.config.ts forwards to the API's resized photos. */
export const MEDIA_PATH = "/media";

const PUBLIC_BUCKET = /^https:\/\/[a-z0-9.-]+-public\.s3\.[a-z0-9-]+\.amazonaws\.com\//;
const PHOTO = /\.(?:jpe?g|png|webp)$/i;

/** The storage key when `src` is a photo in our public bucket or CDN; signed (private) links have a query and are left alone. */
export function storageKey(src: string): string | undefined {
  const base = storeEnv.mediaBaseUrl ? `${storeEnv.mediaBaseUrl}/` : undefined;
  const host = base && src.startsWith(base) ? base : src.match(PUBLIC_BUCKET)?.[0];
  if (!host) return undefined;
  const key = src.slice(host.length);
  return PHOTO.test(key) ? key : undefined;
}

/** next/image asks for one of the widths in next.config.ts; the API makes that size once and keeps it. */
export const mediaLoader: ImageLoader = ({ src, width }) => {
  const key = storageKey(src);
  return key ? `${MEDIA_PATH}/${width}/${key}` : src;
};
