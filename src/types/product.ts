import type { BrandSummary } from "./brand";
import type { ImageAsset, Money } from "./common";

export type ProductVariant = {
  id: string;
  sku: string;
  size: string;
  color?: string;
  /** Units available to sell. 0 = out of stock. */
  stock: number;
};

export type SizeChart = {
  unit: "in" | "cm";
  /** e.g. ["Size", "Chest", "Length", "Shoulder"] */
  columns: string[];
  rows: string[][];
};

/** Dispatch promise shown on the product page (SOW §3.3). */
export type DispatchPromise = {
  minDays: number;
  maxDays: number;
};

/** Who a product is for; drives the Men / Women / Kids tabs on the home page. */
export type Audience = "women" | "men" | "kids";

export type ProductRating = { average: number; count: number };

export type ProductSale = { name: string; slug: string; percent: number };

/** A sale running now (GET /store/sales). Prices arrive already discounted. */
export type Sale = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: ImageAsset;
  discountPercent: number;
  startsAt: string;
  endsAt: string;
};

/** Lightweight shape used in grids and cards. */
export type ProductSummary = {
  id: string;
  slug: string;
  name: string;
  brand: BrandSummary;
  price: Money;
  compareAtPrice?: Money;
  /** The running sale this price comes from (for the "-30%" badge). */
  sale?: ProductSale;
  image: ImageAsset;
  hoverImage?: ImageAsset;
  isNew: boolean;
  inStock: boolean;
  audience: Audience;
  rating?: ProductRating;
  /** Facets for the home "Trending products" filter chips. */
  category: string;
  fabric: string;
  color: string;
  occasion: string;
  /** Sizes currently in stock. */
  sizes: string[];
};

export type Product = Omit<ProductSummary, "image" | "hoverImage" | "sizes"> & {
  sellerId: string;
  description: string;
  images: ImageAsset[];
  /** Leaf of the category tree the brand filed this product under. */
  categoryId: string;
  /** Curated collections it belongs to (kurtas, new-in, …). */
  categorySlugs: string[];
  variants: ProductVariant[];
  sizeChart?: SizeChart;
  material: string;
  care: string[];
  dispatch: DispatchPromise;
  createdAt: string;
};

/** relevance: for a search; best matches and matching brands first. */
export type SortOption = "relevance" | "newest" | "trending" | "top-rated" | "price-asc" | "price-desc";

/** The search box dropdown (GET /store/home?search= → search). */
export type SearchSuggestions = {
  query: string;
  products: ProductSummary[];
  productTotal: number;
  brands: { id: string; name: string; slug: string }[];
  /** path: the category's place in the tree, e.g. "women/unstitched/lawn". */
  categories: { id: string; name: string; slug: string; path: string }[];
};

export type ProductFilters = {
  collection?: string;
  /** One sale's products (sale slug). */
  sale?: string;
  /** Products in any running sale (the Sale page). */
  onSale?: boolean;
  /** Category id; matches products filed under it or any of its children. */
  category?: string;
  brand?: string;
  q?: string;
  sizes?: string[];
  colors?: string[];
  /** Average rating of at least this many stars. */
  minRating?: number;
  minPrice?: number;
  maxPrice?: number;
  sort?: SortOption;
  page?: number;
  pageSize?: number;
};

export type FacetOption = { value: string; label: string; count: number };

export type ProductFacets = {
  sizes: FacetOption[];
  price: { min: number; max: number };
  colors?: FacetOption[];
  /** value: the category path ("beauty/makeup/lipstick"). */
  categories?: FacetOption[];
  /** Highest average rating among the products; 0 when none is rated. */
  topRating?: number;
  /** Running sales these products are in. value: the sale's slug. */
  sales?: FacetOption[];
  /** The brand's collections, on its page. value: the collection's slug. */
  collections?: FacetOption[];
};
