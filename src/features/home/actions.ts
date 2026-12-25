"use server";

import { listTrendingProducts } from "@/services";
import type { TrendingFilterKey, TrendingPage, TrendingQuery, TrendingSort } from "@/types";

const SORTS: TrendingSort[] = ["recommended", "new", "top-rated", "budget"];
const KEYS: TrendingFilterKey[] = ["category", "fabric", "size", "brand", "price", "color", "occasion"];

/** Trending products for a tab, filter chips and page; called as the shopper changes them or scrolls. */
export async function loadTrendingAction(query: TrendingQuery): Promise<TrendingPage> {
  // Server actions are public endpoints: keep only known keys and short string lists.
  const filters: TrendingQuery["filters"] = {};
  for (const key of KEYS) {
    const values = query.filters?.[key];
    if (Array.isArray(values)) filters[key] = values.filter((v) => typeof v === "string").slice(0, 20).map((v) => v.slice(0, 100));
  }
  return listTrendingProducts({
    sort: SORTS.includes(query.sort) ? query.sort : "recommended",
    filters,
    page: Math.min(100, Math.max(1, Math.floor(Number(query.page)) || 1)),
  });
}
