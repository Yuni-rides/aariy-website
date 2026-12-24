"use server";

import { listProducts } from "@/services";
import type { Paginated, ProductSummary } from "@/types";
import { listingFilters, type ListingScope, type SearchParams } from "./lib/filters";

const PARAM_KEYS = ["q", "collection", "category", "rating", "price", "size", "color", "discount", "sort"];

const clean = (value: unknown) => (typeof value === "string" && value ? value.slice(0, 200) : undefined);

/** The next page of a listing, called as the shopper scrolls. */
export async function loadListingAction(input: {
  scope: ListingScope;
  params: SearchParams;
  page: number;
}): Promise<Paginated<ProductSummary>> {
  // Server actions are public endpoints: keep only known keys and short strings.
  const params: SearchParams = {};
  for (const key of PARAM_KEYS) {
    const value = input.params?.[key];
    params[key] = Array.isArray(value)
      ? value.map(clean).filter((v) => v !== undefined).slice(0, 20)
      : clean(value);
  }
  const scope: ListingScope = {};
  for (const key of ["collection", "brand", "category", "sale"] as const) {
    const value = clean(input.scope?.[key]);
    if (value) scope[key] = value;
  }
  if (input.scope?.onSale === true) scope.onSale = true;

  const page = Math.min(1000, Math.max(1, Math.floor(Number(input.page)) || 1));
  return listProducts({ ...listingFilters(params, scope), page });
}
