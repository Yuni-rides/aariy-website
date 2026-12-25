import type { ProductFilters, SortOption } from "@/types";
import { toArray, toNumber } from "@/lib/utils";

export type SearchParams = Record<string, string | string[] | undefined>;

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  // Only offered on search results.
  { value: "relevance", label: "Best match" },
  { value: "newest", label: "Newest" },
  { value: "trending", label: "Trending" },
  { value: "top-rated", label: "Top rated" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

/**
 * Price buckets in PKR (major units), stored in the URL as "min-max" and sent to the API as PKR.
 * Labels on screen come from PriceRangeText, in the shopper's currency; these are the PKR fallback.
 */
export const PRICE_RANGES = [
  { value: "0-5000", label: "Under PKR 5,000" },
  { value: "5000-10000", label: "PKR 5,000 – 10,000" },
  { value: "10000-20000", label: "PKR 10,000 – 20,000" },
  { value: "20000-", label: "Over PKR 20,000" },
];

export const PAGE_SIZE = 12;

/** ?discount= value for products in any running sale; other values are one sale's slug. */
export const ANY_SALE = "all";

/** URL params that narrow a listing. Any of these makes the page noindex (SOW §3.11). */
const FILTER_KEYS = ["collection", "category", "rating", "price", "size", "color", "discount", "sort"] as const;

export function parseFilters(params: SearchParams): ProductFilters {
  const sort = (Array.isArray(params.sort) ? params.sort[0] : params.sort) as SortOption | undefined;
  const price = Array.isArray(params.price) ? params.price[0] : params.price;
  // Only known buckets and 1 to 5 stars: the API answers 400 to anything else.
  const [min, max] = PRICE_RANGES.some((r) => r.value === price) ? price!.split("-") : [];
  const rating = toNumber(params.rating);
  const discount = toArray(params.discount)[0];
  const q = typeof params.q === "string" ? params.q.trim() || undefined : undefined;
  return {
    collection: typeof params.collection === "string" ? params.collection : undefined,
    category: toArray(params.category)[0],
    minRating: rating && rating >= 1 && rating <= 5 ? rating : undefined,
    sizes: toArray(params.size),
    colors: toArray(params.color),
    onSale: discount === ANY_SALE || undefined,
    sale: discount === ANY_SALE ? undefined : discount,
    minPrice: min ? Number(min) * 100 : undefined,
    maxPrice: max ? Number(max) * 100 : undefined,
    sort: SORT_OPTIONS.some((o) => o.value === sort) && (sort !== "relevance" || q) ? sort : q ? "relevance" : "newest",
    page: Math.max(1, Math.floor(toNumber(params.page) ?? 1)),
    pageSize: PAGE_SIZE,
    q,
  };
}

/** Fixed scope of a listing, e.g. a collection, category, brand or sale. URL filters are applied on top. */
export type ListingScope = Pick<ProductFilters, "collection" | "brand" | "category" | "sale" | "onSale">;

export function listingFilters(params: SearchParams, scope: ListingScope): ProductFilters {
  const picked = parseFilters(params);
  const filters = { ...picked, ...scope };
  // On a category page the Category filter narrows to one of its sub categories.
  if (scope.category && picked.category?.startsWith(`${scope.category}/`)) filters.category = picked.category;
  return filters;
}

export function hasActiveFilters(params: SearchParams): boolean {
  return FILTER_KEYS.some((key) => toArray(params[key]).length > 0);
}

/** Rebuilds a query string from params, applying overrides (undefined removes a key). */
export function buildQuery(params: SearchParams, overrides: Record<string, string | string[] | undefined> = {}): string {
  const merged = { ...params, ...overrides };
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    for (const v of toArray(value)) query.append(key, v);
  }
  const str = query.toString();
  return str ? `?${str}` : "";
}
