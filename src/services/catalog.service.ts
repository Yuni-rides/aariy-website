import { cacheLife, cacheTag } from "next/cache";
import { useMockBrands, useMockCategories, useMockCollections, useMocks, usesLiveProducts } from "@/config/env";
import { apiClient, cacheTags, endpoints, isNotFound } from "@/lib/api";
import * as mock from "@/mocks/handlers";
import { mockCategories } from "@/mocks/categories";
import { mockCollections } from "@/mocks/collections";
import {
  fetchCategoryTree,
  fetchCollection,
  fetchCollections,
  fetchProduct,
  fetchProductCards,
  fetchSale,
  fetchSales,
  fetchSearchSuggestions,
  fetchStoreFacets,
  fetchStoreProducts,
} from "./storefront-api";
import { flattenCategories } from "@/lib/categories";
import type { Category, Collection, FacetOption, Paginated, Product, ProductFacets, ProductFilters, ProductSummary, Sale, SearchSuggestions } from "@/types";

/**
 * Catalogue reads. Every function is cached with 'use cache' and tagged,
 * so pages are served from the static shell and refreshed by revalidateTag
 * when the backend reports a change.
 *
 * Integration: set NEXT_PUBLIC_DATA_SOURCE=api. Only the `else` branches run.
 * Brand (BRANDS_SOURCE), collection (COLLECTIONS_SOURCE), category (CATEGORIES_SOURCE)
 * and home (HOME_SOURCE) pages can go live first.
 */

/** Whether this listing reads the live storefront API. */
function isLiveListing(filters: ProductFilters): boolean {
  // Sales and search run on the API.
  if (filters.sale || filters.onSale) return true;
  if (filters.q) return usesLiveProducts;
  if (filters.brand) return !useMockBrands;
  if (filters.collection) return !useMockCollections;
  // Category ids are API paths once the tree is live.
  if (filters.category) return !useMockCategories;
  return false;
}

/** Live products can be opened from the home, brand, collection or category pages. */
const liveProducts = usesLiveProducts;

/** Tabs shown above the collection pages while they run on mock data. */
const MOCK_TAB_SLUGS = ["all", "new-in", "eid-edit", "wedding", "under-5000"];

export async function listProducts(filters: ProductFilters = {}): Promise<Paginated<ProductSummary>> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.products);
  if (isLiveListing(filters)) return fetchStoreProducts(filters);
  if (useMocks) return mock.listProducts(filters);
  return apiClient.get(endpoints.products, {
    query: { ...filters, sizes: filters.sizes },
  });
}

/**
 * Choices for the Category filter, by path. A category page offers its own sub categories (the API
 * includes everything under them). Elsewhere: the categories these products are filed under, or, when
 * there are too many products to know them all, the main categories and their children.
 */
function categoryOptions(tree: Category[], used: FacetOption[], complete: boolean, parent?: string): FacetOption[] {
  if (!parent && complete) return used;
  const entries = flattenCategories(tree);
  const options = parent
    ? (entries.find((e) => e.category.id === parent)?.category.children ?? []).map((c) => ({ value: c.id, label: c.name }))
    : entries
        .filter((e) => e.path.length <= 2)
        .map((e) => ({ value: e.category.id, label: e.path.map((c) => c.name).join(" › ") }));
  return options
    .map((o) => ({
      ...o,
      count: used.filter((u) => u.value === o.value || u.value.startsWith(`${o.value}/`)).reduce((n, u) => n + u.count, 0),
    }))
    .filter((o) => !complete || o.count > 0);
}

export async function getProductFacets(filters: ProductFilters = {}): Promise<ProductFacets> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.products);
  if (isLiveListing(filters)) {
    const { complete, ...facets } = await fetchStoreFacets(filters);
    return { ...facets, categories: categoryOptions(await getCategoryTree(), facets.categories ?? [], complete, filters.category) };
  }
  if (useMocks) return mock.getFacets(filters);
  return apiClient.get(endpoints.facets, { query: { collection: filters.collection, brand: filters.brand, q: filters.q } });
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.products, cacheTags.product(slug));
  // Sample products stay on mock data; anything else (live brand and collection products) comes from the API.
  const sample = useMocks ? mock.getProduct(slug) : null;
  if (sample) return sample;
  if (useMocks && !liveProducts) return null;
  try {
    return liveProducts ? await fetchProduct(slug) : await apiClient.get<Product>(endpoints.product(slug));
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export async function getRelatedProducts(slug: string): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.product(slug));
  if (useMocks && (!liveProducts || mock.getProduct(slug))) return mock.getRelated(slug);
  if (liveProducts) {
    // No related endpoint yet: more from the same brand.
    const product = await getProductBySlug(slug);
    if (!product) return [];
    const { items } = await fetchStoreProducts({ brand: product.brand.slug, sort: "newest", pageSize: 5 });
    return items.filter((p) => p.slug !== slug).slice(0, 4);
  }
  return apiClient.get(endpoints.relatedProducts(slug));
}

/** Slugs to prerender at build time. Unlisted slugs render on first visit and are then cached. */
export async function getProductSlugsForBuild(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  if (useMocks) return mock.listProducts({ pageSize: 1000 }).items.map((p) => p.slug);
  const res = await apiClient.get<Paginated<ProductSummary>>(endpoints.products, { query: { pageSize: 200, sort: "newest" } });
  return res.items.map((p) => p.slug);
}

export async function listCollections(): Promise<Collection[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.collections);
  if (!useMockCollections) return fetchCollections();
  if (useMocks) return mockCollections;
  return apiClient.get(endpoints.collections);
}

/** Tabs above /collections/all and /collections/<slug>: "All" first, then the collections. */
export async function listCollectionTabs(): Promise<Collection[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.collections);
  if (!useMockCollections) return fetchCollections();
  return MOCK_TAB_SLUGS.map((slug) => mockCollections.find((c) => c.slug === slug)).filter((c) => c !== undefined);
}

export async function getCollectionBySlug(slug: string): Promise<Collection | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.collections, cacheTags.collection(slug));
  if (useMocks && useMockCollections) return mockCollections.find((c) => c.slug === slug) ?? null;
  try {
    if (!useMockCollections) return await fetchCollection(slug);
    return await apiClient.get<Collection>(endpoints.collection(slug));
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

/** Sales running now. Short cache: a sale can start or end at any minute. */
export async function listSales(): Promise<Sale[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.sales);
  return fetchSales();
}

/** null when the sale has ended, is switched off or doesn't exist (the API answers 404). */
export async function getSaleBySlug(slug: string): Promise<Sale | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.sales);
  try {
    return await fetchSale(slug);
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

/** The whole category tree (menu, category pages, breadcrumbs). Small enough to load in one call. */
export async function getCategoryTree(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.categories);
  if (!useMockCategories) return fetchCategoryTree();
  if (useMocks) return mockCategories;
  return apiClient.get(endpoints.categories);
}

/** The search box dropdown: matching products, brands and categories (GET /store/home?search=). */
export async function getSearchSuggestions(query: string): Promise<SearchSuggestions> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.products);
  return fetchSearchSuggestions(query);
}

/** Trending products, shown when a search finds nothing (GET /store/products?sort=trending). */
export async function listSearchFallbackProducts(limit = 12): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.products);
  return (await fetchProductCards({ sort: "trending", limit })).items;
}
