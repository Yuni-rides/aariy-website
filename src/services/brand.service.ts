import { cacheLife, cacheTag } from "next/cache";
import { useMockBrands, useMocks } from "@/config/env";
import { apiClient, cacheTags, endpoints, isNotFound } from "@/lib/api";
import * as mock from "@/mocks/handlers";
import type { Brand, BrandCollection, BrandShowcase, Paginated } from "@/types";
import { fetchBrand, fetchBrandCollections, fetchBrandPage, fetchBrands } from "./storefront-api";

/** Brands per page on /brands. Fills 2 and 3 column rows evenly. */
export const BRANDS_PAGE_SIZE = 24;

export async function listBrands(): Promise<Brand[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.brands);
  if (useMockBrands) return mock.listBrands();
  return fetchBrands();
}

/** One page of the brands directory (/brands?page=n). */
export async function listBrandPage(page: number): Promise<Paginated<Brand>> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.brands);
  if (!useMockBrands) return fetchBrandPage(page, BRANDS_PAGE_SIZE);
  const all = mock.listBrands();
  return {
    items: all.slice((page - 1) * BRANDS_PAGE_SIZE, page * BRANDS_PAGE_SIZE),
    page,
    pageSize: BRANDS_PAGE_SIZE,
    total: all.length,
    totalPages: Math.max(1, Math.ceil(all.length / BRANDS_PAGE_SIZE)),
  };
}

export async function getBrandBySlug(slug: string): Promise<Brand | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.brands, cacheTags.brand(slug));
  if (useMockBrands) return mock.getBrand(slug);
  try {
    return await fetchBrand(slug);
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

/**
 * Brands with a few products each. Pass slugs for an editorial pick
 * (home hero), or omit them for trending order (most-reviewed first).
 */
export async function listBrandShowcases(options: {
  slugs?: string[];
  productsPerBrand: number;
  limit?: number;
}): Promise<BrandShowcase[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.brands, cacheTags.products);
  if (useMocks) return mock.listBrandShowcases(options);
  return apiClient.get(endpoints.brandShowcases, {
    query: { slugs: options.slugs, productsPerBrand: options.productsPerBrand, limit: options.limit },
  });
}

/** Collections inside one brand's store, for its Collections tab. */
export async function listBrandCollections(slug: string): Promise<BrandCollection[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.brand(slug), cacheTags.products);
  if (useMockBrands) return mock.listBrandCollections(slug);
  return fetchBrandCollections(slug);
}
