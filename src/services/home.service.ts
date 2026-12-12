import { cacheLife, cacheTag } from "next/cache";
import { useMockHome } from "@/config/env";
import { routes } from "@/config/routes";
import { PRICE_RANGES } from "@/features/catalog/lib/filters";
import { homeContent } from "@/features/home/data/home-content";
import { cacheTags } from "@/lib/api";
import { flattenCategories, pictureLeaves } from "@/lib/categories";
import { toMajor } from "@/lib/money";
import type {
  Audience,
  BrandShowcase,
  Category,
  HeroSlide,
  HomePage,
  ProductSummary,
  TrendingFilterKey,
  TrendingOption,
  TrendingPage,
  TrendingQuery,
  TrendingSort,
} from "@/types";
import { listBrandShowcases } from "./brand.service";
import { getCategoryTree, listProducts } from "./catalog.service";
import { fetchBrands, fetchHome, fetchProductCards, type StoreProductQuery } from "./storefront-api";

/**
 * The home page. With HOME_SOURCE=api:
 *   GET /store/home        categories, hero banners, trending stores (one call)
 *   GET /store/products    New Arrivals per tab (sort=newest&category=men|women|kids)
 *                          and Trending products (tabs → sort, chips → filters, paged)
 * Otherwise everything comes from the mock catalogue.
 */

const AUDIENCES: Audience[] = ["men", "women", "kids"];
const NEW_ARRIVALS_LIMIT = 12;
/** Trending products per request. While more remain, the last 4 show blurred as the loader row. */
export const TRENDING_PAGE_SIZE = 16;

const SIZE_ORDER = ["2-3Y", "4-5Y", "6-7Y", "8-9Y", "10-11Y", "XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];
const bySize = (a: string, b: string) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b);

/* Mock catalogue */

async function mockProducts(): Promise<ProductSummary[]> {
  return (await listProducts({ sort: "newest", pageSize: 1000 })).items;
}

function priceBucket(product: ProductSummary) {
  const amount = toMajor(product.price);
  return PRICE_RANGES.find((r) => {
    const [min, max] = r.value.split("-");
    return amount >= Number(min) && (!max || amount < Number(max));
  })?.value;
}

function valuesOf(product: ProductSummary, key: TrendingFilterKey): string[] {
  switch (key) {
    case "size":
      return product.sizes;
    case "brand":
      return [product.brand.slug];
    case "price":
      return [priceBucket(product) ?? ""];
    default:
      return [product[key]];
  }
}

function mockOptions(products: ProductSummary[]): Record<TrendingFilterKey, TrendingOption[]> {
  const distinct = (key: TrendingFilterKey) => {
    const values = [...new Set(products.flatMap((p) => valuesOf(p, key)))].filter(Boolean);
    return (key === "size" ? values.sort(bySize) : values).map((value) => ({ value, label: value }));
  };
  const brands = new Map(products.map((p) => [p.brand.slug, p.brand.name]));
  return {
    category: distinct("category"),
    fabric: distinct("fabric"),
    size: distinct("size"),
    brand: [...brands].map(([value, label]) => ({ value, label })),
    price: PRICE_RANGES,
    color: distinct("color"),
    occasion: distinct("occasion"),
  };
}

function sortMock(products: ProductSummary[], sort: TrendingSort) {
  const list = [...products];
  switch (sort) {
    case "recommended":
      return list.sort((a, b) => (b.rating?.count ?? 0) - (a.rating?.count ?? 0));
    case "new":
      return list.filter((p) => p.isNew);
    case "top-rated":
      return list.sort((a, b) => (b.rating?.average ?? 0) - (a.rating?.average ?? 0));
    case "budget":
      return list.sort((a, b) => a.price.amount - b.price.amount);
  }
}

function mockTrending(products: ProductSummary[], { sort, filters, page }: TrendingQuery): TrendingPage {
  const matching = products.filter((p) =>
    Object.entries(filters).every(
      ([key, picked]) => !picked?.length || valuesOf(p, key as TrendingFilterKey).some((v) => picked.includes(v)),
    ),
  );
  const sorted = sortMock(matching, sort);
  return {
    items: sorted.slice((page - 1) * TRENDING_PAGE_SIZE, page * TRENDING_PAGE_SIZE),
    page,
    hasMore: sorted.length > page * TRENDING_PAGE_SIZE,
  };
}

function showcaseSlide({ brand, products }: BrandShowcase): HeroSlide {
  return {
    id: brand.id,
    title: brand.name,
    image: brand.banner,
    logo: brand.logo,
    wordmark: brand.wordmark,
    rating: brand.rating,
    ctaLabel: "Shop all",
    href: routes.brand(brand.slug),
    products,
  };
}

async function mockHome(): Promise<HomePage> {
  const [categoryTree, hero, trendingStores, products] = await Promise.all([
    getCategoryTree(),
    listBrandShowcases({ slugs: [...homeContent.heroBrandSlugs], productsPerBrand: 4 }),
    listBrandShowcases({ productsPerBrand: 2, limit: homeContent.trendingStoresLimit }),
    mockProducts(),
  ]);
  const newIn = products.filter((p) => p.isNew);
  return {
    categoryTree,
    heroSlides: hero.map(showcaseSlide),
    trendingStores,
    categories: pictureLeaves(categoryTree).map(({ category, href }) => ({ category, href })),
    newArrivals: Object.fromEntries(
      AUDIENCES.map((a) => [a, newIn.filter((p) => p.audience === a).slice(0, NEW_ARRIVALS_LIMIT)]),
    ) as Record<Audience, ProductSummary[]>,
    trending: mockTrending(products, { sort: "recommended", filters: {}, page: 1 }),
    trendingOptions: mockOptions(products),
  };
}

/* Live API */

const API_SORT: Record<TrendingSort, StoreProductQuery["sort"]> = {
  recommended: "trending",
  new: "newest",
  "top-rated": "top_rated",
  budget: "price_asc",
};

/** Values the API matches on for the attribute and colour chips (category fields aren't exposed yet). */
const FABRICS = ["Lawn", "Cotton", "Cambric", "Khaddar", "Linen", "Chiffon", "Silk", "Organza", "Velvet", "Karandi"];
const OCCASIONS = ["Casual", "Festive", "Eid", "Formal", "Wedding"];
const COLORS = ["Black", "White", "Ivory", "Beige", "Maroon", "Red", "Pink", "Peach", "Mustard", "Olive", "Green", "Teal", "Blue", "Navy"];
const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

const plain = (values: string[]): TrendingOption[] => values.map((value) => ({ value, label: value }));

function liveQuery({ sort, filters, page }: TrendingQuery): StoreProductQuery {
  const attrs = [
    filters.fabric?.length ? `fabric:${filters.fabric.join("|")}` : "",
    filters.occasion?.length ? `occasion:${filters.occasion.join("|")}` : "",
  ].filter(Boolean);
  // Price chips are PKR buckets ("5000-10000"); the API takes paisa.
  const [min, max] = (filters.price?.[0] ?? "").split("-");
  return {
    sort: API_SORT[sort],
    // The API takes one category and one brand.
    category: filters.category?.[0],
    brand: filters.brand?.[0],
    sizes: filters.size,
    colors: filters.color?.map((c) => c.toLowerCase()),
    attrs: attrs.length ? attrs.join(",") : undefined,
    minPrice: min ? Number(min) * 100 : undefined,
    maxPrice: max ? Number(max) * 100 : undefined,
    page,
    limit: TRENDING_PAGE_SIZE,
  };
}

async function liveTrending(query: TrendingQuery): Promise<TrendingPage> {
  const result = await fetchProductCards(liveQuery(query), `Trending products (tab: ${query.sort}, page ${query.page})`);
  return { items: result.items, page: result.page, hasMore: result.page < result.totalPages };
}

/** Main categories and their children, as "Women › Clothing". */
function categoryOptions(tree: Category[]): TrendingOption[] {
  return flattenCategories(tree)
    .filter((e) => e.path.length <= 2)
    .map((e) => ({ value: e.category.id, label: e.path.map((c) => c.name).join(" › ") }));
}

async function liveHome(): Promise<HomePage> {
  const [home, categoryTree, brands, trending, ...tabs] = await Promise.all([
    fetchHome(),
    getCategoryTree(),
    fetchBrands("Brands (Trending products › Brands filter)"),
    liveTrending({ sort: "recommended", filters: {}, page: 1 }),
    ...AUDIENCES.map((category) =>
      fetchProductCards({ sort: "newest", category, limit: NEW_ARRIVALS_LIMIT }, `New Arrivals (${category})`),
    ),
  ]);
  return {
    categoryTree,
    heroSlides: home.heroSlides,
    trendingStores: home.trendingStores.slice(0, homeContent.trendingStoresLimit),
    // Hide categories the API says are empty; it no longer always sends the count.
    categories: home.categories
      .filter((c) => c.productCount !== 0)
      .map(({ category, path }) => ({ category, href: routes.category(path.split("/")) })),
    newArrivals: Object.fromEntries(AUDIENCES.map((a, i) => [a, tabs[i].items])) as Record<Audience, ProductSummary[]>,
    trending,
    trendingOptions: {
      category: categoryOptions(categoryTree),
      fabric: plain(FABRICS),
      size: plain(SIZES),
      brand: brands.map((b) => ({ value: b.slug, label: b.name })),
      price: PRICE_RANGES,
      color: plain(COLORS),
      occasion: plain(OCCASIONS),
    },
  };
}

/* Public */

export async function getHomePage(): Promise<HomePage> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.products, cacheTags.brands, cacheTags.categories);
  return useMockHome ? mockHome() : liveHome();
}

/** One page of Trending products for a tab and set of filter chips. */
export async function listTrendingProducts(query: TrendingQuery): Promise<TrendingPage> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.products);
  return useMockHome ? mockTrending(await mockProducts(), query) : liveTrending(query);
}
