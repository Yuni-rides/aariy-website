
export const env = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  dataSource: (process.env.NEXT_PUBLIC_DATA_SOURCE ?? "mock") as "mock" | "api",
  apiBaseUrl: (process.env.API_BASE_URL ?? "http://localhost:4000").replace(/\/$/, ""),
  gaId: process.env.NEXT_PUBLIC_GA_ID ?? "",
} as const;


export const mailEnv = {
  host: process.env.SMTP_HOST ?? "",
  port: Number(process.env.SMTP_PORT || 587),
  user: process.env.SMTP_USER ?? "",
  pass: process.env.SMTP_PASS ?? "",
  /** Each form has its own inbox, falling back to the shared one (BOOKING_TO_EMAIL is the old name). */
  sellerTo: process.env.SELLER_TO_EMAIL || process.env.MAIL_TO_EMAIL || process.env.BOOKING_TO_EMAIL || "",
  contactTo: process.env.CONTACT_TO_EMAIL || process.env.MAIL_TO_EMAIL || process.env.BOOKING_TO_EMAIL || "",
} as const;

export const useMocks = env.dataSource === "mock";

/**
 * Sign-in can use the real API while the catalog is still mocked:
 * set AUTH_SOURCE=api (and API_BASE_URL). Defaults to the data source.
 */
export const useMockAuth = (process.env.AUTH_SOURCE ?? env.dataSource) === "mock";

/**
 * The Brands pages (directory, brand page, its tabs and products) can use the real
 * API while the rest of the catalog is still mocked: set BRANDS_SOURCE=api.
 */
export const useMockBrands = (process.env.BRANDS_SOURCE ?? env.dataSource) === "mock";

/**
 * The collection pages (/collections/all and /collections/<slug>: tabs, heading, products)
 * can use the real API while the rest of the catalog is still mocked: set COLLECTIONS_SOURCE=api.
 */
export const useMockCollections = (process.env.COLLECTIONS_SOURCE ?? env.dataSource) === "mock";

/**
 * Product reviews can use the real API while the catalog is still mocked: set REVIEWS_SOURCE=api.
 * Products that come from the API (BRANDS_SOURCE / COLLECTIONS_SOURCE) always read live reviews.
 * Writing a review needs a real buyer sign-in (AUTH_SOURCE=api).
 */
export const useMockReviews = (process.env.REVIEWS_SOURCE ?? env.dataSource) === "mock";

/**
 * The home page (hero banners, trending stores, category circles, new arrivals, trending products)
 * can use the real API while the rest of the catalog is still mocked: set HOME_SOURCE=api.
 */
export const useMockHome = (process.env.HOME_SOURCE ?? env.dataSource) === "mock";

/**
 * The category tree (left menu, category pages and their products, breadcrumbs) from the API:
 * set CATEGORIES_SOURCE=api.
 */
export const useMockCategories = (process.env.CATEGORIES_SOURCE ?? env.dataSource) === "mock";

/**
 * The footer, contact details and the pages staff write (policies, about, contact, added pages).
 * Follows the home page; SITE_SOURCE=api or mock sets it on its own.
 */
export const useMockSite =
  (process.env.SITE_SOURCE ?? process.env.HOME_SOURCE ?? env.dataSource) === "mock";

/** Some page lists live API products, so product pages (and their reviews) must read the API too. */
export const usesLiveProducts =
  !useMockBrands || !useMockCollections || !useMockHome || !useMockCategories;

export const storeEnv = {
  /** S3 bucket URL put in front of image keys the API returns without a host (e.g. "sellers/…/logo.png"). */
  mediaBaseUrl: (process.env.NEXT_PUBLIC_S3_BASE_URL ?? "").replace(/\/$/, ""),
} as const;
