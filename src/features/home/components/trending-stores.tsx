"use client";

import { Children, type ReactNode } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons";
import { ButtonLink } from "@/components/ui";
import { routes } from "@/config/routes";
import { useRowScroll } from "@/hooks/use-row-scroll";

export function TrendingStores({ children }: { children: ReactNode }) {
  const { listRef, atStart, atEnd, scroll } = useRowScroll(Children.count(children));

  return (
    <section aria-labelledby="trending-stores" className="container-site">
      <div className="mb-5 flex min-h-9 items-center justify-between gap-4">
        <h2 id="trending-stores" className="text-2xl font-semibold md:text-3xl">
          Trending stores
        </h2>
        <div className="flex shrink-0 items-center gap-2.5">
          {/* No arrows when every store already fits. */}
          {!(atStart && atEnd) && (
            <>
              <button
                type="button"
                onClick={() => scroll(-1)}
                disabled={atStart}
                aria-label="Scroll stores left"
                className="flex size-9 items-center justify-center rounded-full bg-surface shadow-pill transition-opacity enabled:hover:bg-subtle disabled:cursor-default disabled:opacity-40"
              >
                <ArrowLeftIcon width={18} height={18} />
              </button>
              <button
                type="button"
                onClick={() => scroll(1)}
                disabled={atEnd}
                aria-label="Scroll stores right"
                className="flex size-9 items-center justify-center rounded-full bg-surface shadow-pill transition-opacity enabled:hover:bg-subtle disabled:cursor-default disabled:opacity-40"
              >
                <ArrowRightIcon width={18} height={18} />
              </button>
            </>
          )}
          {/* On mobile the bottom menu's Stores tab goes there. */}
          <ButtonLink href={routes.brands()} size="sm" className="max-md:hidden">
            More stores
          </ButtonLink>
        </div>
      </div>
      <ul
        ref={listRef}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 md:-mx-6 md:scroll-px-6 md:px-6 xl:-mx-10 xl:scroll-px-10 xl:px-10 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
    </section>
  );
}
