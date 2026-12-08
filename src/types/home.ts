import type { BrandShowcase } from "./brand";
import type { Category } from "./category";
import type { ImageAsset } from "./common";
import type { Audience, ProductSummary } from "./product";

/** One slide of the home hero: a brand (or category, collection, product, sale) with four products. */
export type HeroSlide = {
  id: string;
  title: string;
  subtitle?: string;
  /** Wide background photo. */
  image?: ImageAsset;
  /** Small round logo beside the title. */
  logo?: ImageAsset;
  /** Brand wordmark shown large (falls back to the title). */
  wordmark?: ImageAsset;
  rating?: { average: number; count: number };
  ctaLabel: string;
  href: string;
  products: ProductSummary[];
};

/** A round "Categories" link on the home page. */
export type HomeCategory = {
  category: Category;
  href: string;
};

export type TrendingFilterKey = "category" | "fabric" | "size" | "brand" | "price" | "color" | "occasion";
export type TrendingSort = "recommended" | "new" | "top-rated" | "budget";
export type TrendingOption = { value: string; label: string };

export type TrendingQuery = {
  sort: TrendingSort;
  /** Picked values per filter chip; empty arrays mean no filter. */
  filters: Partial<Record<TrendingFilterKey, string[]>>;
  page: number;
};

export type TrendingPage = {
  items: ProductSummary[];
  page: number;
  hasMore: boolean;
};

export type HomePage = {
  /** Left menu. */
  categoryTree: Category[];
  heroSlides: HeroSlide[];
  trendingStores: BrandShowcase[];
  categories: HomeCategory[];
  newArrivals: Record<Audience, ProductSummary[]>;
  trending: TrendingPage;
  /** Choices inside each Trending products filter chip. */
  trendingOptions: Record<TrendingFilterKey, TrendingOption[]>;
};
