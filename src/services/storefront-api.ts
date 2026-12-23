import { storeEnv } from "@/config/env";
import { ApiError, apiClient, endpoints } from "@/lib/api";
import type {
  Brand,
  BrandCollection,
  BrandShowcase,
  Category,
  HeroSlide,
  Collection,
  CurrencyCode,
  ImageAsset,
  Money,
  Paginated,
  Product,
  ProductFacets,
  ProductFilters,
  ProductSummary,
  Sale,
  SearchSuggestions,
} from "@/types";
import { routes } from "@/config/routes";

/**
 * Live storefront API for the home, category, brand and collection pages (public, no token).
 * Replies are { status, code, message, data }; lists put { data: [...], meta } inside data.
 * Everything here maps the API's shapes onto the types the UI already uses.
 */

export type Envelope<T> = { status: boolean; code: string; message: string; data: T };
export type ApiList<T> = { data: T[]; meta: { page: number; limit: number; total: number } };
export type ApiMoney = { amountMinor: number; currency: string };

type ApiBrand = {
  name: string;
  slug: string;
  story: string | null;
  isVerified: boolean;
  logo: string | null;
  banner?: string | null;
  city?: string | null;
  productCount?: number;
  rating?: ApiRating | null;
  /** Only with ?withProducts=n (and on /store/home trendingStores). */
  products?: ApiProduct[];
};

type ApiRating = { average: number; count: number };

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

export type ApiProduct = {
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
  sale?: { name: string; slug: string; percent: number } | null;
  rating?: ApiRating | null;
  dispatchDays?: { min: number; max: number } | null;
};

type ApiCategory = {
  id: string;
  name: string;
  slug: string;
  path: string;
  image: string | null;
  productCount?: number;
  children?: ApiCategory[];
};

type ApiBannerTarget = {
  name?: string;
  slug?: string;
  path?: string;
  logo?: string | null;
  rating?: ApiRating | null;
};

type ApiBanner = {
  id: string;
  title: string;
  subtitle: string | null;
  image: string | null;
  mobileImage: string | null;
  ctaLabel: string | null;
  link: { type: "BRAND" | "CATEGORY" | "COLLECTION" | "PRODUCT" | "SALE" | "URL"; target: ApiBannerTarget | null; url: string | null };
  products: ApiProduct[];
};

type ApiHome = {
  market: string;
  currency: string;
  categories: ApiCategory[];
  banners: ApiBanner[];
  trendingStores: ApiBrand[];
  newArrivals: ApiProduct[];
  trendingProducts: ApiProduct[];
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
  sale?: { name: string; slug: string; percent: number } | null;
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

/**
 * TEMP: dev-only log of a homepage API call (name, request, full response) in the terminal running next dev.
 * Calls are cached ("use cache"), so a log shows only when the cache refills. Remove once the home page is done.
 */
function logApi(name: string, path: string, query: object, response: unknown) {
  if (process.env.NODE_ENV !== "development") return;
  const qs = new URLSearchParams(
    Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => [k, Array.isArray(v) ? v.join(",") : String(v)]),
  ).toString();
  console.log(`
[API] ${name}
GET ${path}${qs ? `?${qs}` : ""}
${JSON.stringify(response, null, 2)}`);
}

/**
 * Every storefront call sends market=ALL, so all products and stores show whatever country the
 * shopper picks; prices come back in PKR and the browser converts them (see useLocaleStore).
 */
const market = () => ({ market: "ALL" });

/** Full URLs pass through; bare storage keys get the S3 base URL (NEXT_PUBLIC_S3_BASE_URL) in front. */
export function mediaUrl(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  if (/^https?:\/\//.test(value)) return value;
  return storeEnv.mediaBaseUrl ? `${storeEnv.mediaBaseUrl}/${value.replace(/^\//, "")}` : undefined;
}

function image(value: string | null | undefined, alt: string, width: number, height: number): ImageAsset | undefined {
  const url = mediaUrl(value);
  return url ? { url, alt, width, height } : undefined;
}

export function toMoney(value: ApiMoney): Money {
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
    rating: b.rating?.count ? b.rating : undefined,
  };
}

export function toProduct(p: ApiProduct): ProductSummary {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: { id: p.brand.slug, slug: p.brand.slug, name: p.brand.name, verified: p.brand.isVerified },
    price: toMoney(p.price),
    compareAtPrice: p.compareAtPrice ? toMoney(p.compareAtPrice) : undefined,
    sale: p.sale ?? undefined,
    image: image(p.image, p.name, 800, 1000) ?? { url: PLACEHOLDER_IMAGE, alt: p.name, width: 800, height: 1000 },
    isNew: p.collections?.some((c) => c.slug === NEW_IN_SLUG) ?? false,
    inStock: p.inStock,
    sizes: p.sizes,
    rating: p.rating?.count ? p.rating : undefined,
    // Not in the card API; only the home page filters use these.
    audience: "women",
    category: "",
    fabric: "",
    color: "",
    occasion: "",
  };
}

const SORT: Record<NonNullable<ProductFilters["sort"]>, NonNullable<StoreProductQuery["sort"]>> = {
  relevance: "relevance",
  newest: "newest",
  trending: "trending",
  "top-rated": "top_rated",
  "price-asc": "price_asc",
  "price-desc": "price_desc",
};

/** The API's own product-list params, for callers (the home page) that need more than ProductFilters. */
export type StoreProductQuery = {
  brand?: string;
  collection?: string;
  /** Category path, e.g. "women/clothing"; includes everything under it. */
  category?: string;
  sort?: "relevance" | "newest" | "trending" | "top_rated" | "price_asc" | "price_desc";
  sizes?: string[];
  colors?: string[];
  /** e.g. "fabric:Lawn|Cotton,occasion:Eid" */
  attrs?: string;
  /** Minor units (paisa). */
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  search?: string;
  /** One sale's products. */
  sale?: string;
  /** Products in any running sale. */
  onSale?: boolean;
  page?: number;
  limit?: number;
};

async function getProducts(query: StoreProductQuery, logAs?: string) {
  const params = {
    ...market(),
    ...query,
    sizes: query.sizes?.length ? query.sizes : undefined,
    colors: query.colors?.length ? query.colors : undefined,
  };
  const res = await apiClient.get<Envelope<ApiList<ApiProduct>>>(endpoints.storeProducts, { query: params });
  if (logAs) logApi(logAs, endpoints.storeProducts, params, res);
  return res.data;
}

function getProductPage(filters: ProductFilters, limit: number) {
  return getProducts({
    brand: filters.brand,
    // "all" is the frontend's own tab: no collection filter.
    collection: filters.collection === ALL_COLLECTION.slug ? undefined : filters.collection,
    category: filters.category,
    sort: filters.sort ? SORT[filters.sort] : undefined,
    sizes: filters.sizes,
    colors: filters.colors,
    minRating: filters.minRating,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    search: filters.q,
    sale: filters.sale,
    onSale: filters.onSale || undefined,
    page: filters.page ?? 1,
    limit,
  });
}

function toPaginated(list: ApiList<ApiProduct>): Paginated<ProductSummary> {
  return {
    items: list.data.map(toProduct),
    page: list.meta.page,
    pageSize: list.meta.limit,
    total: list.meta.total,
    totalPages: Math.max(1, Math.ceil(list.meta.total / list.meta.limit)),
  };
}

/** Product cards with any of the API's filters (home page tabs and filter chips). */
/** logAs: name for the dev-only API log. */
export async function fetchProductCards(query: StoreProductQuery, logAs?: string): Promise<Paginated<ProductSummary>> {
  return toPaginated(await getProducts(query, logAs));
}

/* Public calls */

/** One page of the brands directory. */
export async function fetchBrandPage(page: number, limit: number, logAs?: string): Promise<Paginated<Brand>> {
  const params = { ...market(), page, limit };
  const res = await apiClient.get<Envelope<ApiList<ApiBrand>>>(endpoints.brands, { query: params });
  if (logAs) logApi(logAs, endpoints.brands, params, res);
  const { data } = res;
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
export async function fetchBrands(logAs?: string): Promise<Brand[]> {
  return (await fetchBrandPage(1, 100, logAs)).items;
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

/**
 * Throws ApiError 404 ("This collection is not available") when it's off or wrong.
 * No market here: this endpoint answers 404 to market=ALL. The products still load with market=ALL.
 */
export async function fetchCollection(slug: string): Promise<Collection> {
  if (slug === ALL_COLLECTION.slug) return ALL_COLLECTION;
  const { data } = await apiClient.get<Envelope<ApiCollection>>(endpoints.storeCollection(slug));
  return toCollection(data);
}

/* Sales */

type ApiSale = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  discountPercent: number;
  startsAt: string;
  endsAt: string;
};

function toSale(s: ApiSale): Sale {
  return {
    id: s.id,
    name: s.name,
    slug: s.slug,
    description: s.description ?? undefined,
    image: image(s.image, s.name, 1200, 600),
    discountPercent: s.discountPercent,
    startsAt: s.startsAt,
    endsAt: s.endsAt,
  };
}

/** GET /store/sales: only sales running now; upcoming sales aren't listed. */
export async function fetchSales(): Promise<Sale[]> {
  const { data } = await apiClient.get<Envelope<ApiSale[]>>(endpoints.storeSales, { query: market() });
  return data.map(toSale);
}

/** Throws ApiError 404 ("This sale is not running") once it has ended or is switched off. */
export async function fetchSale(slug: string): Promise<Sale> {
  const { data } = await apiClient.get<Envelope<ApiSale>>(endpoints.storeSale(slug), { query: market() });
  return toSale(data);
}

/* Product listings (brand and collection pages) */

export async function fetchStoreProducts(filters: ProductFilters): Promise<Paginated<ProductSummary>> {
  return toPaginated(await getProductPage(filters, filters.pageSize ?? 20));
}

type ApiSearch = {
  query: string;
  products: ApiProduct[];
  productTotal: number;
  brands: { id: string; name: string; slug: string }[];
  categories: { id: string; name: string; slug: string; path: string }[];
};

/** GET /store/home?search=: the search box dropdown (products, brands and categories matching the text). */
export async function fetchSearchSuggestions(search: string): Promise<SearchSuggestions> {
  const res = await apiClient.get<Envelope<{ search: ApiSearch | null }>>(endpoints.storeHome, { query: { ...market(), search } });
  const s = res.data.search;
  if (!s) return { query: search, products: [], productTotal: 0, brands: [], categories: [] };
  return { query: s.query, products: s.products.map(toProduct), productTotal: s.productTotal, brands: s.brands, categories: s.categories };
}

/** Products opened one by one to learn their colours and category, which the list leaves out. */
const FACET_DETAILS = 40;

/** Colours and categories of these products. A product that fails to load is skipped. */
async function fetchDetailFacets(slugs: string[]): Promise<Pick<ProductFacets, "colors" | "categories">> {
  const products = await Promise.all(
    slugs.map((slug) =>
      apiClient
        .get<Envelope<ApiProductDetail>>(endpoints.storeProduct(slug), { query: market() })
        .then((res) => res.data)
        .catch(() => null),
    ),
  );
  const colors = new Map<string, number>();
  const categories = new Map<string, { name: string; count: number }>();
  for (const p of products) {
    if (!p) continue;
    // The API splits colors on commas, so a name holding one can't be filtered.
    for (const color of new Set(p.variants.map((v) => v.color?.trim())))
      if (color && !color.includes(",")) colors.set(color, (colors.get(color) ?? 0) + 1);
    if (p.category) categories.set(p.category.path, { name: p.category.name, count: (categories.get(p.category.path)?.count ?? 0) + 1 });
  }
  const names = [...categories.values()].map((c) => c.name);
  // "Sneakers" sits under Women, Men and Kids: show which one when names repeat.
  const label = (path: string, name: string) =>
    names.filter((n) => n === name).length > 1 ? `${name} (${path.split("/")[0]})` : name;
  return {
    colors: [...colors].map(([value, count]) => ({ value, label: value, count })).sort((a, b) => a.label.localeCompare(b.label)),
    categories: [...categories]
      .map(([value, { name, count }]) => ({ value, label: label(value, name), count }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  };
}

/** No facets endpoint yet: the options come from the first 100 matching products, colours and categories from the first 40. */
export async function fetchStoreFacets(filters: ProductFilters): Promise<ProductFacets & { complete: boolean }> {
  const { data, meta } = await getProductPage(
    { brand: filters.brand, collection: filters.collection, category: filters.category, q: filters.q, sale: filters.sale, onSale: filters.onSale },
    100,
  );
  const counts = new Map<string, number>();
  for (const p of data) for (const s of p.sizes) counts.set(s, (counts.get(s) ?? 0) + 1);
  const order = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];
  const rank = (s: string) => (order.indexOf(s) === -1 ? order.length : order.indexOf(s));
  const sizes = [...counts]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([value, count]) => ({ value, label: value, count }));
  const prices = data.map((p) => p.price.amountMinor);
  const sales = new Map<string, { name: string; count: number }>();
  for (const { sale } of data) if (sale) sales.set(sale.slug, { name: sale.name, count: (sales.get(sale.slug)?.count ?? 0) + 1 });
  return {
    sizes,
    price: { min: prices.length ? Math.min(...prices) : 0, max: prices.length ? Math.max(...prices) : 0 },
    topRating: Math.max(0, ...data.map((p) => p.rating?.average ?? 0)),
    sales: [...sales].map(([value, { name, count }]) => ({ value, label: name, count })),
    // Every product was opened, so its categories are the full list.
    complete: meta.total <= FACET_DETAILS,
    ...(await fetchDetailFacets(data.slice(0, FACET_DETAILS).map((p) => p.slug))),
  };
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
    sale: p.sale ?? undefined,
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

/* Categories */

/** Rail art for the main categories; the API has no icon or tint yet. */
const CATEGORY_ART: Record<string, Pick<Category, "icon" | "tint">> = {
  men: { icon: "/images/categories/men.webp", tint: "#c9dcfa" },
  women: { icon: "/images/categories/women.webp", tint: "#fde8df" },
  kids: { icon: "/images/categories/kids.webp", tint: "#d6e4fb" },
  beauty: { icon: "/images/categories/beauty.webp", tint: "#fdd9dd" },
  jewellery: { icon: "/images/categories/jewelry.webp", tint: "#fdf2c4" },
  jewelry: { icon: "/images/categories/jewelry.webp", tint: "#fdf2c4" },
};

/** id = the API path ("women/clothing"): product listings filter by it and product pages point at it. */
function toCategory(c: ApiCategory): Category {
  const art = CATEGORY_ART[c.path];
  return {
    id: c.path,
    slug: c.slug,
    name: c.name,
    image: mediaUrl(c.image),
    icon: art?.icon ?? mediaUrl(c.image),
    tint: art?.tint,
    children: c.children?.length ? c.children.map(toCategory) : undefined,
  };
}

export async function fetchCategoryTree(): Promise<Category[]> {
  const res = await apiClient.get<Envelope<ApiList<ApiCategory>>>(endpoints.storeCategories, { query: market() });
  logApi("Category tree (left menu, category pages)", endpoints.storeCategories, market(), res);
  return res.data.data.map(toCategory);
}

/* Home page */

export type HomeData = {
  categories: { category: Category; path: string; productCount?: number }[];
  heroSlides: HeroSlide[];
  trendingStores: BrandShowcase[];
};

function bannerHref(link: ApiBanner["link"]): string {
  const t = link.target;
  switch (link.type) {
    case "BRAND":
      return t?.slug ? routes.brand(t.slug) : routes.brands();
    case "CATEGORY":
      return t?.path ? routes.category(t.path.split("/")) : routes.home();
    case "COLLECTION":
      return t?.slug ? routes.collection(t.slug) : routes.home();
    case "PRODUCT":
      return t?.slug ? routes.product(t.slug) : routes.home();
    case "SALE":
      return t?.slug ? routes.sale(t.slug) : routes.sales();
    case "URL":
      return link.url ?? routes.home();
  }
}

function toShowcase(b: ApiBrand): BrandShowcase {
  const brand = toBrand(b);
  // The API has one wide banner; it also fills the portrait store card.
  brand.cover = image(b.banner, `${b.name} collection`, 600, 840);
  return { brand, products: (b.products ?? []).map(toProduct) };
}

/** Hero slides from the admin's banners; until any exist, the trending stores fill the slider. */
function toHeroSlides(home: ApiHome, stores: BrandShowcase[]) {
  if (!home.banners.length) {
    return stores.map(({ brand, products }) => ({
      id: brand.slug,
      title: brand.name,
      image: brand.banner,
      logo: brand.logo,
      rating: brand.rating,
      ctaLabel: "Shop all",
      href: routes.brand(brand.slug),
      products,
    }));
  }
  return home.banners.map((b) => {
    const t = b.link.target;
    return {
      id: b.id,
      title: b.title,
      subtitle: b.subtitle ?? undefined,
      image: image(b.image, b.title, 1600, 760),
      logo: image(t?.logo, `${t?.name ?? b.title} logo`, 96, 96),
      rating: t?.rating?.count ? t.rating : undefined,
      ctaLabel: b.ctaLabel || "Shop all",
      href: bannerHref(b.link),
      products: b.products.map(toProduct),
    };
  });
}

/** GET /store/home: categories, banners and trending stores in one call. */
export async function fetchHome(): Promise<HomeData> {
  const res = await apiClient.get<Envelope<ApiHome>>(endpoints.storeHome, { query: market() });
  logApi("Home (categories, banners, trending stores)", endpoints.storeHome, market(), res);
  const { data } = res;
  const trendingStores = data.trendingStores.map(toShowcase);
  return {
    categories: data.categories.map((c) => ({ category: toCategory(c), path: c.path, productCount: c.productCount })),
    heroSlides: toHeroSlides(data, trendingStores),
    trendingStores,
  };
}

/* Locale (header "Choose your location" picker) */

export type LocaleCountry = { code: string; name: string; flag: string; currency: string; currencyAvailable: boolean };
/** rate: how much of this currency 1 PKR is worth (USD 0.0036). */
export type LocaleCurrency = { code: string; name: string; symbol: string; decimals: number; rate: number };
type ApiLocale = { countries: LocaleCountry[]; currencies: LocaleCurrency[] };
type ApiMarket = { code: string; name: string; currency: string; acceptingOrders: boolean };

/** GET /store/locale: every country (only used for flags) and every currency with its rate from PKR. */
export async function fetchLocale(): Promise<ApiLocale> {
  const res = await apiClient.get<Envelope<ApiLocale>>(endpoints.storeLocale);
  return res.data;
}

export type ApiAddressRules = {
  country: string;
  deliversHere: boolean;
  stateLabel: string;
  states: { code: string; name: string }[];
  phone: { country: string; dialCode: string; example: string; exampleE164?: string };
};

/** GET /store/locale?country=: the address block (states, their label, phone format, whether we deliver there). */
export async function fetchAddressRules(country: string): Promise<ApiAddressRules | null> {
  const res = await apiClient.get<Envelope<{ address?: ApiAddressRules | null }>>(endpoints.storeLocale, { query: { country } });
  return res.data.address ?? null;
}

/** GET /store/markets: the countries we deliver to (acceptingOrders) and each one's default currency. */
export async function fetchMarkets(): Promise<ApiMarket[]> {
  const res = await apiClient.get<Envelope<ApiList<ApiMarket>>>(endpoints.storeMarkets, { query: { limit: 100 } });
  return res.data.data;
}
