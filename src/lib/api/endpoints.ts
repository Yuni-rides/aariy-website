/**
 * Storefront endpoints on the internal API (SOW §6.1: /v1/store guard).
 * Paths are a proposal until the backend publishes its OpenAPI spec;
 * adjust here only, services read from this map.
 */
export const endpoints = {
  products: "/v1/store/products",
  product: (slug: string) => `/v1/store/products/${slug}`,
  /**
   * Live. GET ?page&limit&sort&rating → { data, meta, summary, myReview } (public; a buyer token adds myReview).
   * POST { rating, title?, body? } writes or updates the buyer's review; DELETE removes it. Both need a buyer token.
   */
  productReviews: (slug: string) => `/store/products/${slug}/reviews`,
  relatedProducts: (slug: string) => `/v1/store/products/${slug}/related`,
  facets: "/v1/store/products/facets",
  collections: "/v1/store/collections",
  categories: "/v1/store/categories",
  collection: (slug: string) => `/v1/store/collections/${slug}`,
  /** Live: GET ?page&limit&market → { data: Brand[], meta }. */
  brands: "/store/brands",
  /** Live: GET ?market → one brand, 404 "Brand not found". */
  brand: (slug: string) => `/store/brands/${slug}`,
  /** Live: GET ?brand&market → collections holding that brand's products (the brand page tabs). */
  storeCollections: "/store/collections",
  storeCollection: (slug: string) => `/store/collections/${slug}`,
  /**
   * Live: GET ?brand&collection&category&sort&sizes&colors&attrs&minPrice&maxPrice&minRating&search&market&page&limit
   * → product cards. sort: newest | trending | top_rated | price_asc | price_desc.
   */
  storeProducts: "/store/products",
  /** Live: GET with the storeProducts filters → sizes, colors, categories, sales, price range and top rating with counts. */
  storeFacets: "/store/products/facets",
  /** Live: GET ?market → product page (variants, size chart, delivery promise), 404 when unavailable. */
  storeProduct: (slug: string) => `/store/products/${slug}`,
  /** Live: GET ?market → { categories, banners, sales, trendingStores, newArrivals, trendingProducts } for the home page. */
  storeHome: "/store/home",
  /** Live: GET ?market → the whole category tree ({ data: [...] }, each node with children[]). */
  storeCategories: "/store/categories",
  /** Live: GET ?market=ALL → sales running now (highest discount first, then ending soonest). */
  storeSales: "/store/sales",
  /** Live: GET ?market=ALL → one sale; 404 "This sale is not running" when it ended or is off. */
  storeSale: (slug: string) => `/store/sales/${slug}`,
  /** Live: GET → name, tagline, contact, social links and the footer (text, copyright, link columns). */
  siteSettings: "/store/site-settings",
  /** Live: GET ?page&limit → published pages without their text; one page with it, 404 when not published. */
  sitePages: "/store/pages",
  sitePage: (slug: string) => `/store/pages/${encodeURIComponent(slug)}`,
  storeLocale: "/store/locale",
  storeMarkets: "/store/markets",
  brandShowcases: "/v1/store/brands/showcases",
  brandCollections: (slug: string) => `/v1/store/brands/${slug}/collections`,
  /** Live on the backend; API_BASE_URL is the Postman {{baseUrl}}. */
  auth: {
    /** POST { email } → emails a one-time code. */
    requestOtp: "/store/auth/otp/request",
    /** POST { email, code } → access token and buyer; creates the buyer on first sign-in. */
    verifyOtp: "/store/auth/otp/verify",
    me: "/store/me",
    /**
     * POST { refreshToken } → new accessToken (and refreshToken).
     * The route exists (401 "Session ended" for a bad token); the success shape
     * is assumed to match verify ({ data: { accessToken, refreshToken, sessionExpiresAt } }).
     */
    refresh: "/store/auth/refresh",
  },
  /**
   * Buyer commerce (doc "Storefront APIs: Cart, Checkout, Orders aur Account", Dec 2026).
   * Cart works for guests (X-Cart-Token) and buyers (Bearer); everything else needs a buyer token
   * except the province / city lists.
   */
  cart: "/store/cart",
  cartItems: "/store/cart/items",
  cartItem: (variantId: string) => `/store/cart/items/${variantId}`,
  cartMerge: "/store/cart/merge",
  /** POST, buyer token + Idempotency-Key. Orders are always market PK, in PKR. */
  checkout: "/store/checkout",
  orders: "/store/orders",
  order: (orderNumber: string) => `/store/orders/${encodeURIComponent(orderNumber)}`,
  confirmCod: (orderNumber: string) => `/store/orders/${encodeURIComponent(orderNumber)}/confirm-cod`,
  cancelOrder: (orderNumber: string) => `/store/orders/${encodeURIComponent(orderNumber)}/cancel`,
  returns: (orderNumber: string) => `/store/orders/${encodeURIComponent(orderNumber)}/returns`,
  myReturns: "/store/returns",
  wishlist: "/store/wishlist",
  wishlistItem: (productId: string) => `/store/wishlist/${productId}`,
  addresses: "/store/me/addresses",
  address: (id: string) => `/store/me/addresses/${id}`,
  deletionRequest: "/store/me/deletion-request",
  /** POST multipart { purpose: RETURN_EVIDENCE | PROFILE_IMAGE, file | files (≤5) }, buyer token → { data: [{ key, fileId, url }] }. */
  mediaUpload: "/media/upload",
  /** Public: GET ?countryCode=PK; GET ?regionId&isActive=true&search. */
  provinces: "/provinces",
  cities: "/cities",
  sellerApplications: "/v1/store/seller-applications",
  /** Live on the backend; Become a seller signs the brand up straight away. */
  sellerAuth: {
    /** POST { email } → emails a 6-digit code. */
    registerOtp: "/seller/auth/register/otp",
    /** POST { fullName, email, phone, password, code, businessName, acceptTerms } → creates the seller. */
    register: "/seller/auth/register",
  },
} as const;
