import Link from "next/link";
import { EmptyState } from "@/components/ui";
import { routes } from "@/config/routes";
import { cn } from "@/lib/utils";
import type { BrandCollection } from "@/types";

/**
 * One tab per collection in the brand's store. Plain links (?collection=slug),
 * so each tab has its own URL and works without JavaScript.
 */
export function BrandCollectionTabs({
  brandSlug,
  collections,
  active,
}: {
  brandSlug: string;
  collections: BrandCollection[];
  active: string;
}) {
  return (
    <nav aria-label="Collections" className="container-site mb-8">
      <ul className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {collections.map(({ collection, productCount }) => {
          const isActive = collection.slug === active;
          return (
            <li key={collection.slug} className="shrink-0">
              <Link
                href={`${routes.brandCollections(brandSlug)}?collection=${encodeURIComponent(collection.slug)}`}
                scroll={false}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
                  isActive ? "border-ink bg-ink text-bg" : "border-line bg-surface hover:border-ink",
                )}
              >
                {collection.title}
                <span className={cn("text-xs", isActive ? "text-bg/70" : "text-muted")}>{productCount}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function NoBrandCollections() {
  return (
    <div className="container-site">
      <EmptyState title="No collections yet" description="This store hasn't grouped its products into collections." />
    </div>
  );
}
