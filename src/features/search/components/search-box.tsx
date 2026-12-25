"use client";

import Form from "next/form";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { SearchIcon } from "@/components/icons";
import Image from "@/components/ui/image";
import { routes } from "@/config/routes";
import { PriceText } from "@/features/locale/components/price-text";
import type { SearchSuggestions } from "@/types";
import { searchSuggestionsAction } from "../actions";

const DEBOUNCE_MS = 300;
const MIN_CHARS = 2;
/** The API sends up to 24; the dropdown shows the first few, the rest are on the results page. */
const PRODUCTS_SHOWN = 6;

/**
 * Search input with a suggestions dropdown (GET /store/home?search=): brands, categories and
 * products as the shopper types (300 ms debounce, from 2 characters). Enter, or "View all",
 * opens /search?q= with the full results.
 */
export function SearchBox({ defaultValue = "", autoFocus = false }: { defaultValue?: string; autoFocus?: boolean }) {
  const [text, setText] = useState(defaultValue);
  const [result, setResult] = useState<SearchSuggestions | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const listId = useId();
  const trimmed = text.trim();
  const shown = trimmed.length >= MIN_CHARS && result?.query.toLowerCase() === trimmed.toLowerCase() ? result : null;

  useEffect(() => {
    if (trimmed.length < MIN_CHARS) return;
    let live = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      const next = await searchSuggestionsAction(trimmed);
      if (!live) return;
      setLoading(false);
      if (next) setResult({ ...next, query: trimmed });
    }, DEBOUNCE_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [trimmed]);

  // Close when focus or a click goes elsewhere.
  useEffect(() => {
    const close = (e: Event) => {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, []);

  const empty = shown && shown.productTotal === 0 && shown.brands.length === 0 && shown.categories.length === 0;

  return (
    <div ref={wrapper} className="relative max-w-2xl" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <Form action={routes.search()} role="search" onSubmit={() => setOpen(false)}>
        <label htmlFor={`${listId}-input`} className="sr-only">
          Search products and brands
        </label>
        <input
          id={`${listId}-input`}
          name="q"
          type="search"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          autoFocus={autoFocus}
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && Boolean(shown)}
          aria-controls={listId}
          placeholder="Search kurtas, brands, fabrics…"
          className="h-14 w-full rounded-full border border-line bg-surface pl-14 pr-6 text-base focus:border-ink focus:outline-none"
        />
        <SearchIcon className="pointer-events-none absolute left-5 top-7 -translate-y-1/2 text-muted" />
      </Form>

      {open && trimmed.length >= MIN_CHARS && (shown || loading) && (
        <div
          id={listId}
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-[70vh] overflow-y-auto rounded-card border border-line bg-surface p-4 shadow-lg"
        >
          {!shown ? (
            <p className="text-sm text-muted" aria-live="polite">
              Searching…
            </p>
          ) : empty ? (
            <p className="text-sm text-muted" aria-live="polite">
              No results for &ldquo;{shown.query}&rdquo;
            </p>
          ) : (
            <div className="flex flex-col gap-5" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
              {shown.brands.length > 0 && (
                <section>
                  <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted">Brands</h2>
                  <ul className="flex flex-wrap gap-2">
                    {shown.brands.map((b) => (
                      <li key={b.id}>
                        <Link href={routes.brand(b.slug)} className="inline-flex rounded-full border border-line px-3 py-1.5 text-sm hover:border-ink">
                          {b.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {shown.categories.length > 0 && (
                <section>
                  <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted">Categories</h2>
                  <ul className="flex flex-wrap gap-2">
                    {shown.categories.map((c) => (
                      <li key={c.id}>
                        <Link
                          href={routes.category(c.path.split("/"))}
                          className="inline-flex rounded-full border border-line px-3 py-1.5 text-sm hover:border-ink"
                        >
                          {c.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {shown.products.length > 0 && (
                <section>
                  <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted">Products</h2>
                  <ul className="flex flex-col gap-1">
                    {shown.products.slice(0, PRODUCTS_SHOWN).map((p) => (
                      <li key={p.id}>
                        <Link href={routes.product(p.slug)} className="flex items-center gap-3 rounded-md p-2 hover:bg-subtle">
                          <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-subtle">
                            <Image src={p.image.url} alt="" fill sizes="48px" className="object-cover object-top" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm">{p.name}</span>
                            <span className="block truncate text-xs text-muted">{p.brand.name}</span>
                          </span>
                          <span className="text-sm font-medium">
                            <PriceText value={p.price} />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {shown.productTotal > 0 && (
                <Link href={routes.search(shown.query)} className="text-center text-sm font-medium text-accent hover:underline">
                  View all {shown.productTotal} {shown.productTotal === 1 ? "result" : "results"}
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
