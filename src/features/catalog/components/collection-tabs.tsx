import Link from "next/link";
import { routes } from "@/config/routes";
import { cn } from "@/lib/utils";
import type { Collection } from "@/types";

/**
 * Tabs above /collections/all and /collections/<slug>. Each tab is its own page with its own URL,
 * so it can be shared and indexed. "All" is labelled "All" rather than its heading "All Products".
 */
export function CollectionTabs({ collections, active }: { collections: Collection[]; active: string }) {
  return (
    <nav aria-label="Collections" className="container-site mb-8">
      <ul className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {collections.map((c) => {
          const isActive = c.slug === active;
          return (
            <li key={c.slug} className="shrink-0">
              <Link
                href={routes.collection(c.slug)}
                scroll={false}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                  isActive ? "border-ink bg-ink text-bg" : "border-line bg-surface hover:border-ink",
                )}
              >
                {c.slug === "all" ? "All" : c.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
