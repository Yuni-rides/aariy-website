"use client";

import { AnimatePresence, m } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { ArrowLeftIcon, ArrowRightIcon, ChevronDownIcon } from "@/components/icons";
import { PriceRangeText } from "@/features/locale/components/price-range-text";
import { cn, toArray } from "@/lib/utils";
import type { ProductFacets } from "@/types";
import { ANY_SALE, buildQuery, PRICE_RANGES, SORT_OPTIONS, type SearchParams } from "../lib/filters";

type FilterKey = "category" | "collection" | "rating" | "price" | "size" | "color" | "discount";
type Option = { value: string; label: ReactNode };

/** These take one value; size and colour take several. */
const SINGLE: FilterKey[] = ["category", "collection", "rating", "price", "discount"];
const EASE = [0.22, 1, 0.36, 1] as const;
const PANEL_WIDTH = 240;

/**
 * One row of filter chips above a listing, each opening a list of options, plus the sort menu.
 * The choices live in the URL, so a filtered page can be shared and the server fetches the products.
 * A chip only shows when these products have something to filter by.
 */
export function FilterBar({ facets, params, total }: { facets: ProductFacets; params: SearchParams; total: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Ticks show at once, and a second tick builds on the first while the page is still loading.
  const [current, setCurrent] = useOptimistic(params);
  const [open, setOpen] = useState<{ key: FilterKey; left: number } | null>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const rootRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  const chips: { key: FilterKey; label: string; options: Option[] }[] = [
    { key: "category" as const, label: "Category", options: facets.categories ?? [] },
    { key: "collection" as const, label: "Collection", options: facets.collections ?? [] },
    {
      key: "rating" as const,
      label: "Ratings",
      options: [4, 3, 2, 1]
        .filter((n) => n <= (facets.topRating ?? 0))
        .map((n) => ({ value: String(n), label: `${n} ${n === 1 ? "star" : "stars"} & up` })),
    },
    {
      key: "price" as const,
      label: "Price",
      options: PRICE_RANGES.map((r) => ({ value: r.value, label: <PriceRangeText value={r.value} /> })),
    },
    { key: "size" as const, label: "Size", options: facets.sizes },
    { key: "color" as const, label: "Color", options: facets.colors ?? [] },
    {
      key: "discount" as const,
      label: "Discount",
      options: facets.sales?.length ? [{ value: ANY_SALE, label: "All sales" }, ...facets.sales] : [],
    },
  ].filter((chip) => chip.options.length > 0);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // The arrows show only when chips are hidden on that side.
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const update = () =>
      setEdges({ start: row.scrollLeft <= 1, end: row.scrollLeft + row.clientWidth >= row.scrollWidth - 1 });
    const onScroll = () => {
      update();
      setOpen(null);
    };
    update();
    row.addEventListener("scroll", onScroll, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(row);
    return () => {
      row.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [chips.length]);

  const apply = (change: Record<string, string | string[] | undefined>) => {
    const next = { ...current, ...change, page: undefined };
    startTransition(() => {
      setCurrent(next);
      router.push(pathname + buildQuery(next), { scroll: false });
    });
  };

  const toggle = (key: FilterKey, value: string) => {
    const picked = toArray(current[key]);
    if (picked.includes(value)) apply({ [key]: picked.filter((v) => v !== value) });
    else apply({ [key]: SINGLE.includes(key) ? [value] : [...picked, value] });
  };

  // The row scrolls sideways and would clip a menu inside it, so the menu sits beside the row, under its chip.
  const openPanel = (key: FilterKey, button: HTMLButtonElement) => {
    if (open?.key === key) return setOpen(null);
    const root = rootRef.current!.getBoundingClientRect();
    const left = button.getBoundingClientRect().left - root.left;
    setOpen({ key, left: Math.max(0, Math.min(left, root.width - PANEL_WIDTH)) });
  };

  const scroll = (dir: 1 | -1) => rowRef.current?.scrollBy({ left: dir * 240, behavior: "smooth" });
  const active = chips.find((c) => c.key === open?.key);
  const searching = typeof current.q === "string" && current.q.trim() !== "";
  const arrow =
    "absolute top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface shadow-pill hover:bg-subtle";

  return (
    <div className="mb-6">
      <div ref={rootRef} className="relative">
        <div className="relative">
          <div ref={rowRef} className="flex gap-2.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {chips.map(({ key, label }) => {
              const count = toArray(current[key]).length;
              const isOpen = open?.key === key;
              return (
                <div key={key} className="flex shrink-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={(e) => openPanel(key, e.currentTarget)}
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? "filter-panel" : undefined}
                    className={cn(
                      "inline-flex h-11 items-center gap-2 rounded-lg border bg-surface px-4 text-sm transition-colors",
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
                  {key === "category" && chips.length > 1 && <span aria-hidden className="h-7 w-px bg-line" />}
                </div>
              );
            })}
          </div>
          {!edges.start && (
            <button type="button" onClick={() => scroll(-1)} aria-label="Scroll filters left" className={cn(arrow, "left-0")}>
              <ArrowLeftIcon width={16} height={16} />
            </button>
          )}
          {!edges.end && (
            <button type="button" onClick={() => scroll(1)} aria-label="Scroll filters right" className={cn(arrow, "right-0")}>
              <ArrowRightIcon width={16} height={16} />
            </button>
          )}
        </div>

        <AnimatePresence>
          {open && active && (
            <m.fieldset
              key={open.key}
              id="filter-panel"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: EASE }}
              style={{ left: open.left, width: PANEL_WIDTH }}
              className="absolute top-full z-30 mt-2 max-h-72 overflow-y-auto rounded-xl border border-line bg-surface p-2 shadow-pill"
            >
              <legend className="sr-only">{active.label}</legend>
              {active.options.map((option) => (
                <label
                  key={option.value}
                  className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-subtle"
                >
                  <input
                    type="checkbox"
                    checked={toArray(current[active.key]).includes(option.value)}
                    onChange={() => toggle(active.key, option.value)}
                    className="size-4 shrink-0 accent-accent"
                  />
                  {option.label}
                </label>
              ))}
            </m.fieldset>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <p className={cn("text-sm text-muted transition-opacity", pending && "opacity-50")} aria-live="polite">
          {total} {total === 1 ? "product" : "products"}
        </p>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted">Sort</span>
          <select
            value={typeof current.sort === "string" ? current.sort : searching ? "relevance" : "newest"}
            onChange={(e) => apply({ sort: e.target.value })}
            className="h-10 rounded-md border border-line bg-surface px-2"
          >
            {SORT_OPTIONS.filter((o) => searching || o.value !== "relevance").map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
