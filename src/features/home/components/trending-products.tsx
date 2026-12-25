"use client";

import { AnimatePresence, m } from "framer-motion";
import { PriceRangeText } from "@/features/locale/components/price-range-text";
import Form from "next/form";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { ChevronDownIcon, FilterIcon, ImageSearchIcon, SearchIcon } from "@/components/icons";
import { routes } from "@/config/routes";
import { cn } from "@/lib/utils";
import type {
  TrendingFilterKey as FilterKey,
  TrendingOption as Option,
  TrendingPage,
  TrendingSort as SortKey,
} from "@/types";
import { loadTrendingAction } from "../actions";
import { NewArrivalCard } from "./new-arrival-card";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "category", label: "Category" },
  { key: "fabric", label: "Fabric" },
  { key: "size", label: "Size" },
  { key: "brand", label: "Brands" },
  { key: "price", label: "Price" },
  { key: "color", label: "Color" },
  { key: "occasion", label: "Occasions" },
];

/** Chips where only one value can be picked: price buckets don't overlap, and the API takes one category and brand. */
const SINGLE: FilterKey[] = ["category", "brand", "price"];

const SORTS: { value: SortKey; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "new", label: "New In" },
  { value: "top-rated", label: "Top rated" },
  { value: "budget", label: "Budget" },
];

const EASE = [0.22, 1, 0.36, 1] as const;
/** Products in the blurred row under the search bar while more remain. */
const TEASER = 4;
const EMPTY: Record<FilterKey, string[]> = {
  category: [],
  fabric: [],
  size: [],
  brand: [],
  price: [],
  color: [],
  occasion: [],
};

/**
 * Figma "Trending products": filter chips (each a dropdown of checkboxes),
 * Recommended / New In / Top rated / Budget tabs, a four-column grid, and,
 * only when more products remain, a blurred row under a floating search bar.
 * That row is the pagination loader: reaching it loads the next page.
 * Tabs, chips and pages are fetched through a server action (the API or the mock catalogue).
 */
export function TrendingProducts({
  initial,
  options,
}: {
  initial: TrendingPage;
  options: Record<FilterKey, Option[]>;
}) {
  const [sort, setSort] = useState<SortKey>("recommended");
  const [selected, setSelected] = useState(EMPTY);
  const [open, setOpen] = useState<FilterKey | null>(null);
  const [result, setResult] = useState(initial);
  const [searching, setSearching] = useState(false);
  const [pending, startTransition] = useTransition();
  const filtersRef = useRef<HTMLDivElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  /** Only the latest request may update the list. */
  const requestId = useRef(0);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!filtersRef.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function load(next: { sort: SortKey; selected: Record<FilterKey, string[]>; page: number }) {
    const id = ++requestId.current;
    startTransition(async () => {
      const page = await loadTrendingAction({ sort: next.sort, filters: next.selected, page: next.page });
      if (id !== requestId.current) return;
      setResult((prev) => (next.page === 1 ? page : { ...page, items: [...prev.items, ...page.items] }));
    });
  }

  function change(next: { sort?: SortKey; selected?: Record<FilterKey, string[]> }) {
    const s = next.sort ?? sort;
    const f = next.selected ?? selected;
    setSort(s);
    setSelected(f);
    load({ sort: s, selected: f, page: 1 });
  }

  const listKey = `${sort}|${JSON.stringify(selected)}`;
  const { items, hasMore } = result;
  const visible = hasMore ? items.slice(0, Math.max(0, items.length - TEASER)) : items;
  const teaser = hasMore ? items.slice(visible.length) : [];
  const activeCount = FILTERS.reduce((n, { key }) => n + selected[key].length, 0);
  const firstPageSize = initial.items.length;

  // Reaching the blurred row loads the next page. Waits while the search bar has focus,
  // so the field doesn't move mid-typing.
  useEffect(() => {
    const loader = loaderRef.current;
    if (!hasMore || searching || pending || !loader) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) load({ sort, selected, page: result.page + 1 });
      },
      { threshold: 0.5 },
    );
    observer.observe(loader);
    return () => observer.disconnect();
  }, [hasMore, searching, pending, sort, selected, result.page]);

  const toggle = (key: FilterKey, value: string) => {
    const has = selected[key].includes(value);
    const next = has ? selected[key].filter((v) => v !== value) : SINGLE.includes(key) ? [value] : [...selected[key], value];
    change({ selected: { ...selected, [key]: next } });
  };

  return (
    <section aria-labelledby="trending-products" className="container-site">
      <h2 id="trending-products" className="text-2xl font-semibold md:text-3xl">
        Trending products
      </h2>

      <div ref={filtersRef} className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => change({ selected: EMPTY })}
          disabled={activeCount === 0}
          aria-label={activeCount ? `Clear ${activeCount} filters` : "Filters"}
          className="relative inline-flex size-10 items-center justify-center rounded-lg border border-line bg-surface shadow-pill transition-colors enabled:hover:border-ink"
        >
          <FilterIcon width={18} height={18} />
          {activeCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex size-4.5 items-center justify-center rounded-full bg-accent text-[10px] font-medium text-accent-ink">
              {activeCount}
            </span>
          )}
        </button>

        {FILTERS.map(({ key, label }) => {
          const count = selected[key].length;
          const isOpen = open === key;
          return (
            <div key={key} className="relative">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : key)}
                aria-expanded={isOpen}
                aria-controls={`trending-filter-${key}`}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-lg border bg-surface px-3 text-sm shadow-pill transition-colors",
                  count || isOpen ? "border-ink" : "border-line hover:border-ink",
                )}
              >
                {label}
                {count > 0 && <span className="text-accent">({count})</span>}
                <ChevronDownIcon
                  width={16}
                  height={16}
                  className={cn("transition-transform duration-300", isOpen && "rotate-180")}
                />
              </button>

              <AnimatePresence>
                {isOpen && (
                  <m.fieldset
                    id={`trending-filter-${key}`}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: EASE }}
                    className="absolute left-0 top-full z-30 mt-2 max-h-72 min-w-52 overflow-y-auto rounded-xl border border-line bg-surface p-2 shadow-pill"
                  >
                    <legend className="sr-only">{label}</legend>
                    {options[key].length === 0 && <p className="px-2.5 py-2 text-sm text-muted">No options yet</p>}
                    {options[key].map((option) => (
                      <label
                        key={option.value}
                        className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-subtle"
                      >
                        <input
                          type="checkbox"
                          checked={selected[key].includes(option.value)}
                          onChange={() => toggle(key, option.value)}
                          className="size-4 accent-accent"
                        />
                        {key === "price" ? <PriceRangeText value={option.value} /> : option.label}
                      </label>
                    ))}
                  </m.fieldset>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      <div role="group" aria-label="Sort trending products" className="mt-5 flex gap-6 text-sm">
        {SORTS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => option.value !== sort && change({ sort: option.value })}
            aria-pressed={sort === option.value}
            className={cn(
              "py-1 transition-colors",
              sort === option.value ? "font-medium text-ink" : "text-muted hover:text-ink",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <m.ul
          key={listKey}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE }}
          aria-busy={pending}
          className={cn(
            "mt-4 grid grid-cols-2 gap-x-4 gap-y-7 transition-opacity md:grid-cols-4 md:gap-x-6",
            pending && "opacity-60",
          )}
        >
          {visible.map((product, i) => (
            <m.li
              key={product.id}
              initial={i < firstPageSize ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE }}
            >
              <NewArrivalCard product={product} />
            </m.li>
          ))}
          {visible.length === 0 && !pending && (
            <li className="col-span-full py-10 text-center text-sm text-muted">
              {activeCount ? (
                <>
                  No products match these filters.{" "}
                  <button type="button" onClick={() => change({ selected: EMPTY })} className="text-ink underline">
                    Clear filters
                  </button>
                </>
              ) : (
                "No products here yet."
              )}
            </li>
          )}
        </m.ul>
      </AnimatePresence>

      <div
        ref={loaderRef}
        onFocus={() => setSearching(true)}
        onBlur={() => setSearching(false)}
        className={cn("relative", hasMore ? "mt-7 overflow-hidden" : "mt-10")}
      >
        {hasMore && (
          <>
            <ul
              aria-hidden
              inert
              className="pointer-events-none grid select-none grid-cols-2 gap-x-4 blur-[6px] md:grid-cols-4 md:gap-x-6"
            >
              {teaser.map((product) => (
                <li key={product.id} className="max-h-48 overflow-hidden">
                  <NewArrivalCard product={product} />
                </li>
              ))}
            </ul>
            <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-bg/30 via-bg/60 to-bg" />
          </>
        )}

        <div
          className={cn(
            "flex justify-center px-4",
            hasMore && "absolute inset-x-0 top-1/2 -translate-y-1/2",
          )}
        >
          <Form
            action={routes.search()}
            role="search"
            className="relative flex h-12 w-full max-w-md items-center rounded-full bg-surface pl-5 pr-2 shadow-[0_6px_30px_rgb(0_0_0/0.12)]"
          >
            <SearchIcon width={18} height={18} className="shrink-0" />
            <label htmlFor="trending-search" className="sr-only">
              Search products and brands
            </label>
            <input
              id="trending-search"
              name="q"
              type="search"
              placeholder="What are you looking for?"
              className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm placeholder:text-muted focus:outline-none"
            />
            <Link
              href={routes.search()}
              aria-label="Search by photo"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-ink hover:bg-subtle"
            >
              <ImageSearchIcon width={18} height={18} />
            </Link>
          </Form>
        </div>
      </div>
    </section>
  );
}
