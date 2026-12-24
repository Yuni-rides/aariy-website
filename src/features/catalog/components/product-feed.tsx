"use client";

import { m } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { ProductCard, productGridClass } from "@/components/product";
import { cn } from "@/lib/utils";
import type { Paginated, ProductSummary } from "@/types";
import { loadListingAction } from "../actions";
import { buildQuery, type ListingScope, type SearchParams } from "../lib/filters";

/** The last row, by distance from the end (2, 3 or 4 columns), is blurred while more products remain. */
const BLUR = [
  "max-h-48 overflow-hidden blur-[6px] pointer-events-none select-none",
  "max-h-48 overflow-hidden blur-[6px] pointer-events-none select-none",
  "md:max-h-48 md:overflow-hidden md:blur-[6px] md:pointer-events-none md:select-none",
  "xl:max-h-48 xl:overflow-hidden xl:blur-[6px] xl:pointer-events-none xl:select-none",
];

type ProductFeedProps = {
  initial: Paginated<ProductSummary>;
  basePath: string;
  params: SearchParams;
  scope: ListingScope;
};

/**
 * Listing grid that loads the next page when the shopper reaches the blurred last row, like the home
 * page's Trending products. The next page is also a plain link, for search engines and as a
 * "Load more" button when loading fails. Give it a key per filter choice, so a new one starts over.
 */
export function ProductFeed({ initial, basePath, params, scope }: ProductFeedProps) {
  const [items, setItems] = useState(initial.items);
  const [page, setPage] = useState(initial.page);
  const [totalPages, setTotalPages] = useState(initial.totalPages);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const loaderRef = useRef<HTMLDivElement>(null);

  const hasMore = page < totalPages;
  const pageHref = (p: number) => basePath + buildQuery(params, { page: p > 1 ? String(p) : undefined });

  function loadNext() {
    setFailed(false);
    startTransition(async () => {
      try {
        const next = await loadListingAction({ scope, params, page: page + 1 });
        // A product added meanwhile moves the others down a page, so one can come twice.
        setItems((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...next.items.filter((p) => !seen.has(p.id))];
        });
        setPage(page + 1);
        setTotalPages(next.totalPages);
      } catch {
        setFailed(true);
      }
    });
  }

  useEffect(() => {
    const loader = loaderRef.current;
    if (!hasMore || pending || failed || !loader) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) loadNext();
    });
    observer.observe(loader);
    return () => observer.disconnect();
    // loadNext only depends on the page; the rest is fixed by the key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMore, pending, failed, page]);

  return (
    <>
      {initial.page > 1 && (
        <p className="mb-6 text-center text-sm">
          <Link href={pageHref(initial.page - 1)} rel="prev" className="underline underline-offset-4 hover:text-accent">
            Show previous products
          </Link>
        </p>
      )}
      <ul className={productGridClass} aria-busy={pending}>
        {items.map((product, i) => (
          <m.li
            key={product.id}
            initial={i < initial.items.length ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={cn("transition-[filter] duration-300", hasMore && !failed && BLUR[items.length - 1 - i])}>
              <ProductCard product={product} priority={i < 4} />
            </div>
          </m.li>
        ))}
      </ul>
      {hasMore && (
        <div ref={loaderRef} className="mt-6 flex flex-col items-center gap-3 text-sm">
          {failed && <p role="alert">Couldn&apos;t load more products.</p>}
          <Link
            href={pageHref(page + 1)}
            rel="next"
            prefetch={false}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              if (!pending) loadNext();
            }}
            className="inline-flex h-11 items-center rounded-full bg-surface px-6 font-medium shadow-pill hover:bg-subtle"
          >
            {pending ? "Loading…" : failed ? "Try again" : "Load more"}
          </Link>
        </div>
      )}
    </>
  );
}
