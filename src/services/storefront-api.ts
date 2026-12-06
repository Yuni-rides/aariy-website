import { storeEnv } from "@/config/env";
import { ApiError, apiClient, endpoints } from "@/lib/api";
import type {
  Brand,
  BrandCollection,
  Collection,
  CurrencyCode,
  ImageAsset,
  Money,
  Paginated,
  Product,
  ProductFacets,
  ProductFilters,
  ProductSummary,
} from "@/types";

/**
 * Live storefront API for the Brands and Collections pages (public, no token).
 * Replies are { status, code, message, data }; lists put { data: [...], meta } inside data.
 * Everything here maps the API's shapes onto the types the UI already uses.
 */

type Envelope<T> = { status: boolean; code: string; message: string; data: T };
type ApiList<T> = { data: T[]; meta: { page: number; limit: number; total: number } };
type ApiMoney = { amountMinor: number; currency: string };

type ApiBrand = {
  name: string;
  slug: string;
  story: string | null;
  isVerified: boolean;
  logo: string | null;
  banner?: string | null;
  city?: string | null;
  productCount?: number;
};

type ApiCollection = {
  name: string;
  slug: string;
  description?: string | null;
  image: string | null;
  productCount?: number;
  metaTitle?: string | null;
  metaDescription?: string | null;
  seo?: { title?: string | null; description?: string | null };
};

type ApiProduct = {
  id: string;
  slug: string;
  name: string;
  brand: { name: string; slug: string; isVerified: boolean };
  price: ApiMoney;
  compareAtPrice: ApiMoney | null;
  image: string | null;
  inStock: boolean;
  sizes: string[];
  collections?: { name: string; slug: string }[];
};

type ApiProductDetail = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  material: string | null;
  care: string | null;
  attributes?: Record<string, string | undefined>;
  brand: { name: string; slug: string; isVerified: boolean; logo?: string | null };
  category: { name: string; path: string } | null;
  collections?: { name: string; slug: string }[];
  images: { url: string; alt?: string | null; width?: number; height?: number }[];
  variants: {
    id: string;
    size: string;
    color?: string | null;
    gtin?: string | null;
    price: ApiMoney;
    compareAtPrice: ApiMoney | null;
    available: number;
  }[];
  sizeChart: { unit: string; columns: string[]; rows: string[][] } | null;
  deliveryPromise?: { dispatchBy?: { from: string; to: string } | null } | null;
  soldBy?: string;
};

/** Slug of the admin collection that earns the "New" badge. Confirm with the backend if it changes. */
const NEW_IN_SLUG = "new-in";
const PLACEHOLDER_IMAGE = "/images/placeholder-product.svg";

/** The "All" tab isn't an API collection; its heading and text are fixed. */
export const ALL_COLLECTION: Collection = {
  id: "all",
  slug: "all",
  title: "All Products",
  description: "Everything from every verified brand on Aariy.",
  indexable: true,
};

/** ?market= only when STORE_MARKET is set; servers without the field reject it. */
const market = () => (storeEnv.market ? { market: storeEnv.market } : {});

/** Full URLs pass through; bare storage keys get the S3 base URL (NEXT_PUBLIC_S3_BASE_URL) in front. */
function mediaUrl(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  if (/^https?:\/\//.test(value)) return value;
  return storeEnv.mediaBaseUrl ? `${storeEnv.mediaBaseUrl}/${value.replace(/^\//, "")}` : undefined;
}

function image(value: string | null | undefined, alt: string, width: number, height: number): ImageAsset | undefined {
  const url = mediaUrl(value);
  return url ? { url, alt, width, height } : undefined;
}

function toMoney(value: ApiMoney): Money {
  return { amount: value.amountMinor, currency: value.currency as CurrencyCode };
}

function toBrand(b: ApiBrand): Brand {
  return {
    id: b.slug,
    slug: b.slug,
    name: b.name,
    verified: b.isVerified,
    logo: image(b.logo, `${b.name} logo`, 96, 96),
    banner: image(b.banner, `${b.name} collection`, 1600, 600),
    tagline: b.story ?? "",
    story: b.story ?? "",
    city: b.city ?? "",
    productCount: b.productCount ?? 0,
  };
}

function toProduct(p: ApiProduct): ProductSummary {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: { id: p.brand.slug, slug: p.brand.slug, name: p.brand.name, verified: p.brand.isVerified },
    price: toMoney(p.price),
    compareAtPrice: p.compareAtPrice ? toMoney(p.compareAtPrice) : undefined,
    image: image(p.image, p.name, 800, 1000) ?? { url: PLACEHOLDER_IMAGE, alt: p.name, width: 800, height: 1000 },
    isNew: p.collections?.some((c) => c.slug === NEW_IN_SLUG) ?? false,
    inStock: p.inStock,
    sizes: p.sizes,
    // Not in the card API; only the home page filters use these.
    audience: "women",
    category: "",
    fabric: "",
    color: "",
    occasion: "",
  };
}

const SORT: Record<NonNullable<ProductFilters["sort"]>, string> = {
  newest: "newest",
  "price-asc": "price_asc",
  "price-desc": "price_desc",
};

async function getProductPage(filters: ProductFilters, limit: number) {
  const { data } = await apiClient.get<Envelope<ApiList<ApiProduct>>>(endpoints.storeProducts, {
    query: {
      ...market(),
      brand: filters.brand,
      // "all" is the frontend's own tab: no collection filter.
      collection: filters.collection === ALL_COLLECTION.slug ? undefined : filters.collection,
      sort: filters.sort ? SORT[filters.sort] : undefined,
      sizes: filters.sizes?.length ? filters.sizes : undefined,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      search: filters.q,
      page: filters.page ?? 1,
      limit,
    },
  });
  return data;
}

/* Public calls */

/** One page of the brands directory. */
export async function fetchBrandPage(page: number, limit: number): Promise<Paginated<Brand>> {
  const { data } = await apiClient.get<Envelope<ApiList<ApiBrand>>>(endpoints.brands, {
    query: { ...market(), page, limit },
  });
  // Older servers leave productCount out; fill it from each brand's product total.
  const items = await Promise.all(
    data.data.map(async (b) => {
      const brand = toBrand(b);
      if (b.productCount === undefined) brand.productCount = (await getProductPage({ brand: b.slug }, 1)).meta.total;
      return brand;
    }),
  );
  return {
    items,
    page: data.meta.page,
    pageSize: data.meta.limit,
    total: data.meta.total,
    totalPages: Math.max(1, Math.ceil(data.meta.total / data.meta.limit)),
  };
}

/** Every brand (sitemap, static params). The API caps a page at 100. */
export async function fetchBrands(): Promise<Brand[]> {
  return (await fetchBrandPage(1, 100)).items;
}

/** Throws ApiError 404 when the brand doesn't exist. */
export async function fetchBrand(slug: string): Promise<Brand> {
  const { data } = await apiClient.get<Envelope<ApiBrand>>(endpoints.brand(slug), { query: market() });
  const brand = toBrand(data);
  // Older servers leave productCount out; it equals the brand's product total.
  if (data.productCount === undefined) {
    brand.productCount = (await getProductPage({ brand: slug }, 1)).meta.total;
  }
  return brand;
}

/** The brand page tabs. Empty when the server can't filter collections by brand yet. */
export async function fetchBrandCollections(slug: string): Promise<BrandCollection[]> {
  try {
    const { data } = await apiClient.get<Envelope<ApiList<ApiCollection>>>(endpoints.storeCollections, {
      query: { ...market(), brand: slug, limit: 100 },
    });
    return data.data
      .filter((c) => (c.productCount ?? 1) > 0)
      .map((c) => ({
        collection: { slug: c.slug, title: c.name },
        productCount: c.productCount ?? 0,
        image: image(c.image, c.name, 800, 1000),
      }));
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) {
      console.warn(`[brands] collections by brand not supported by the API yet (${slug})`);
      return [];
    }
    throw error;
  }
}

/* Collections pages */

function toCollection(c: ApiCollection): Collection {
  return {
    id: c.slug,
    slug: c.slug,
    title: c.name,
    description: c.description ?? "",
    image: image(c.image, c.name, 800, 1000),
    indexable: true,
    metaTitle: c.seo?.title ?? c.metaTitle ?? undefined,
    metaDescription: c.seo?.description ?? c.metaDescription ?? undefined,
  };
}

/** The tabs: "All" first, then the admin's order (sort=featured). Empty collections are left out. */
export async function fetchCollections(): Promise<Collection[]> {
  const { data } = await apiClient.get<Envelope<ApiList<ApiCollection>>>(endpoints.storeCollections, {
    query: { ...market(), sort: "featured", limit: 100 },
  });
  return [ALL_COLLECTION, ...data.data.filter((c) => (c.productCount ?? 1) > 0).map(toCollection)];
}

/** Throws ApiError 404 ("This collection is not available") when it's off, wrong or not in this market. */
export async function fetchCollection(slug: string): Promise<Collection> {
  if (slug === ALL_COLLECTION.slug) return ALL_COLLECTION;
  const { data } = await apiClient.get<Envelope<ApiCollection>>(endpoints.storeCollection(slug), { query: market() });
  return toCollection(data);
}

/* Product listings (brand and collection pages) */

export async function fetchStoreProducts(filters: ProductFilters): Promise<Paginated<ProductSummary>> {
  const pageSize = filters.pageSize ?? 20;
  const { data, meta } = await getProductPage(filters, pageSize);
  return {
    items: data.map(toProduct),
    page: meta.page,
    pageSize: meta.limit,
    total: meta.total,
    totalPages: Math.max(1, Math.ceil(meta.total / meta.limit)),
  };
}

/** No facets endpoint yet: sizes come from the first 100 matching products (sizes filter left off). */
export async function fetchStoreFacets(filters: ProductFilters): Promise<ProductFacets> {
  const { data } = await getProductPage({ brand: filters.brand, collection: filters.collection, q: filters.q }, 100);
  const counts = new Map<string, number>();
  for (const p of data) for (const s of p.sizes) counts.set(s, (counts.get(s) ?? 0) + 1);
  const order = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];
  const rank = (s: string) => (order.indexOf(s) === -1 ? order.length : order.indexOf(s));
  const sizes = [...counts]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([value, count]) => ({ value, label: value, count }));
  const prices = data.map((p) => p.price.amountMinor);
  return { sizes, price: { min: prices.length ? Math.min(...prices) : 0, max: prices.length ? Math.max(...prices) : 0 } };
}

/* Product page */

/** Whole days from today until an ISO date (at least 1). */
function daysUntil(date: string): number {
  const ms = new Date(`${date}T00:00:00Z`).getTime() - new Date(new Date().toISOString().slice(0, 10)).getTime();
  return Math.max(1, Math.round(ms / 86_400_000));
}

function toProductDetail(p: ApiProductDetail): Product {
  // Card price = the cheapest variant; on a tie, the one that shows a discount.
  const cheapest = [...p.variants].sort(
    (a, b) => a.price.amountMinor - b.price.amountMinor || Number(!!b.compareAtPrice) - Number(!!a.compareAtPrice),
  )[0];
  const images = p.images
    .map((img, i) => image(img.url, `${p.name}${i ? ` (${i + 1})` : ""}`, img.width || 800, img.height || 1000))
    .filter((img): img is ImageAsset => !!img);
  const dispatchBy = p.deliveryPromise?.dispatchBy;
  const collections = p.collections ?? [];

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    sellerId: p.soldBy ?? p.brand.slug,
    brand: {
      id: p.brand.slug,
      slug: p.brand.slug,
      name: p.brand.name,
      verified: p.brand.isVerified,
      logo: image(p.brand.logo, `${p.brand.name} logo`, 96, 96),
    },
    description: p.description ?? "",
    images: images.length ? images : [{ url: PLACEHOLDER_IMAGE, alt: p.name, width: 800, height: 1000 }],
    price: cheapest ? toMoney(cheapest.price) : { amount: 0, currency: "PKR" },
    compareAtPrice: cheapest?.compareAtPrice ? toMoney(cheapest.compareAtPrice) : undefined,
    isNew: collections.some((c) => c.slug === NEW_IN_SLUG),
    inStock: p.variants.some((v) => v.available > 0),
    // The category tree is still mocked, so the breadcrumb falls back to Home.
    categoryId: p.category?.path ?? "",
    categorySlugs: collections.map((c) => c.slug),
    category: p.category?.name ?? "",
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.gtin ?? v.id,
      size: v.size,
      color: v.color ?? undefined,
      stock: v.available,
    })),
    sizeChart: p.sizeChart?.rows.length
      ? { unit: p.sizeChart.unit.toLowerCase() === "cm" ? "cm" : "in", columns: p.sizeChart.columns, rows: p.sizeChart.rows }
      : undefined,
    material: p.material ?? "",
    care: (p.care ?? "").split(/\r?\n|;/).map((c) => c.trim()).filter(Boolean),
    dispatch: dispatchBy
      ? { minDays: daysUntil(dispatchBy.from), maxDays: daysUntil(dispatchBy.to) }
      : { minDays: 2, maxDays: 4 },
    createdAt: "",
    audience: "women",
    fabric: p.attributes?.fabric ?? p.material ?? "",
    color: p.variants[0]?.color ?? "",
    occasion: p.attributes?.occasion ?? "",
  };
}

/** Throws ApiError 404 ("This product is not available") when it doesn't exist. */
export async function fetchProduct(slug: string): Promise<Product> {
  const res = await apiClient.get<Envelope<ApiProductDetail>>(endpoints.storeProduct(slug), { query: market() });
  // TEMP: remove once the product page is done.
  if (process.env.NODE_ENV === "development") console.log(`[product] ${slug}`, JSON.stringify(res, null, 2));
  return toProductDetail(res.data);
}
