import { cacheLife, cacheTag } from "next/cache";
import { useMockBrands, useMocks } from "@/config/env";
import { apiClient, cacheTags, endpoints, isNotFound } from "@/lib/api";
import * as mock from "@/mocks/handlers";
import type { Brand, BrandCollection, BrandShowcase } from "@/types";
import { fetchBrand, fetchBrandCollections, fetchBrands } from "./storefront-api";

export async function listBrands(): Promise<Brand[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.brands);
  if (useMockBrands) return mock.listBrands();
  return fetchBrands();
}

export async function getBrandBySlug(slug: string): Promise<Brand | null> {
  "use cache";
  cacheLife("hours");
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
  cacheLife("hours");
  cacheTag(cacheTags.brand(slug), cacheTags.products);
  if (useMockBrands) return mock.listBrandCollections(slug);
  return fetchBrandCollections(slug);
}
