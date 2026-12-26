export const routes = {
  home: () => "/",
  collection: (slug: string) => `/collections/${slug}`,
  /** All products; the list opens newest first. */
  newIn: () => "/collections/all",
  category: (path: string[]) => `/categories/${path.join("/")}`,
  brands: () => "/brands",
  brand: (slug: string) => `/brands/${slug}`,
  brandCollections: (slug: string) => `/brands/${slug}/collections`,
  product: (slug: string) => `/products/${slug}`,
  search: (q?: string) =>
    q ? `/search?q=${encodeURIComponent(q)}` : "/search",
  cart: () => "/cart",
  wishlist: () => "/wishlist",
  /** Every running sale and its products. */
  sales: () => "/sale",
  sale: (slug: string) => `/sale/${encodeURIComponent(slug)}`,
  checkout: () => "/checkout",
  checkoutSuccess: (orderNumber: string) =>
    `/checkout/success?order=${encodeURIComponent(orderNumber)}`,
  /** Cash on delivery: the buyer confirms the order here, or it expires. */
  checkoutConfirm: (orderNumber: string) =>
    `/checkout/confirm?order=${encodeURIComponent(orderNumber)}`,
  /** Where the card gateway sends the buyer back (?order=…, &cancelled=1 when they cancel). */
  checkoutResult: (orderNumber: string) =>
    `/checkout/result?order=${encodeURIComponent(orderNumber)}`,
  login: (next?: string) =>
    next ? `/login?next=${encodeURIComponent(next)}` : "/login",
  account: () => "/account",
  profile: () => "/account/profile",
  orders: (page?: number) => (page && page > 1 ? `/account/orders?page=${page}` : "/account/orders"),
  order: (orderNumber: string) => `/account/orders/${orderNumber}`,
  /** Public order page (email link). Guests open it with ?token=<orderToken>; buyers with their session. */
  trackOrder: (orderNumber: string, token?: string) =>
    `/orders/${encodeURIComponent(orderNumber)}${token ? `?token=${encodeURIComponent(token)}` : ""}`,
  orderReturn: (orderNumber: string) => `/account/orders/${orderNumber}/return`,
  addresses: () => "/account/addresses",
  returns: () => "/account/returns",
  contact: () => "/contact",
  about: () => "/about",
  sellerRegister: () => "/become-a-seller",
  policy: (slug: string) => `/policies/${slug}`,
} as const;
