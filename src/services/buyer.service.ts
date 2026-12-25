import { ApiError, apiClient, endpoints } from "@/lib/api";
import { getOrderToken } from "@/lib/order-tokens";
import { clearSessionToken, getSessionToken } from "@/lib/session";
import type {
  AddressInput,
  Cart,
  CartSellerGroup,
  City,
  DateRange,
  Money,
  Order,
  OrderSummary,
  PaymentMethod,
  PlacedOrder,
  ProductSummary,
  Profile,
  Province,
  RefundMethod,
  ReturnCase,
  ReturnReason,
  SavedAddress,
} from "@/types";
import { mediaUrl, toMoney, toProduct, type ApiList, type ApiMoney, type ApiProduct, type Envelope } from "./storefront-api";

/**
 * Buyer commerce on the live API (doc "Storefront APIs: Cart, Checkout, Orders aur Account").
 * Per-buyer data: never cached. The buyer token comes from the session cookie; the guest
 * cart token is passed in by the browser, which keeps it in localStorage.
 * Products, cart and wishlist always use market=ALL; checkout sends the delivery country (PK, US) as market.
 */

const ALL = { market: "ALL" } as const;
const PAGE_SIZE = 20;

const money = (value: ApiMoney | null | undefined): Money => (value ? toMoney(value) : { amount: 0, currency: "PKR" });
const opt = (value: ApiMoney | null | undefined): Money | undefined => (value ? toMoney(value) : undefined);
const str = (value: unknown): string | undefined => (typeof value === "string" && value.trim() ? value : undefined);

export type Page<T> = { items: T[]; page: number; total: number; totalPages: number };
function toPage<A, T>(list: ApiList<A>, map: (a: A) => T): Page<T> {
  const { page, limit, total } = list.meta ?? { page: 1, limit: PAGE_SIZE, total: list.data.length };
  return { items: list.data.map(map), page, total, totalPages: Math.max(1, Math.ceil(total / (limit || PAGE_SIZE))) };
}

async function buyerToken(): Promise<string> {
  const token = await getSessionToken();
  // Same as the API answering 401, so callers send the buyer to sign in.
  if (!token) throw new ApiError(401, "Sign in to continue");
  return token;
}

/* Cart */

type ApiCartLine = {
  variantId: string;
  productSlug: string;
  name: string;
  size?: string | null;
  color?: string | null;
  quantity: number;
  available: number;
  unitPrice: ApiMoney;
  regularPrice?: ApiMoney | null;
  lineTotal: ApiMoney;
};

type ApiCart = {
  cartToken: string | null;
  groups: {
    brand: { id: string; name: string };
    dispatchBy?: string | DateRange | null;
    delivery?: DateRange | null;
    lines: ApiCartLine[];
    charges?: { label: string; kind: string; amount: ApiMoney }[];
    subtotal: ApiMoney;
  }[];
  totals: Partial<Record<"items" | "delivery" | "surcharges" | "tax" | "duties" | "grandTotal", ApiMoney>>;
  problems?: (string | { message?: string })[];
  canCheckout: boolean;
};

function range(value: string | DateRange | null | undefined): DateRange | undefined {
  if (!value) return undefined;
  return typeof value === "string" ? { from: value, to: value } : value;
}

function toCart(c: ApiCart): Cart {
  const groups: CartSellerGroup[] = c.groups.map((g) => ({
    brand: g.brand,
    dispatchBy: range(g.dispatchBy),
    delivery: range(g.delivery),
    charges: (g.charges ?? []).map((ch) => ({ label: ch.label, kind: ch.kind, amount: money(ch.amount) })),
    subtotal: money(g.subtotal),
    lines: g.lines.map((l) => ({
      variantId: l.variantId,
      productSlug: l.productSlug,
      name: l.name,
      size: l.size ?? "",
      color: str(l.color),
      quantity: l.quantity,
      available: l.available,
      unitPrice: money(l.unitPrice),
      regularPrice: opt(l.regularPrice),
      lineTotal: money(l.lineTotal),
    })),
  }));
  const t = c.totals ?? {};
  return {
    groups,
    totals: {
      items: money(t.items),
      delivery: money(t.delivery),
      surcharges: money(t.surcharges),
      tax: money(t.tax),
      duties: money(t.duties),
      grandTotal: money(t.grandTotal),
    },
    problems: (c.problems ?? []).map((p) => (typeof p === "string" ? p : (p.message ?? "This item can't be ordered right now."))),
    canCheckout: c.canCheckout,
    count: groups.reduce((n, g) => n + g.lines.reduce((m, l) => m + l.quantity, 0), 0),
  };
}

export type CartResult = { cart: Cart; cartToken: string | null; signedIn: boolean };

/** Signed-in buyers send only their token; guests send X-Cart-Token (if they have one yet). */
async function cartAuth(cartToken?: string | null): Promise<{ token?: string; signedIn: boolean; headers: Record<string, string> }> {
  const token = await getSessionToken();
  if (token) return { token, signedIn: true, headers: {} };
  return { signedIn: false, headers: cartToken ? { "X-Cart-Token": cartToken } : {} };
}

function cartResult(data: ApiCart, signedIn: boolean, previous?: string | null): CartResult {
  return { cart: toCart(data), cartToken: signedIn ? null : (data.cartToken ?? previous ?? null), signedIn };
}

type CartCall = (auth: { token?: string; headers: Record<string, string> }) => Promise<Envelope<ApiCart>>;

/**
 * Runs a cart call as the buyer, or as a guest with the basket token. The API answers 401 to an
 * expired or wrong buyer token (it no longer falls back to a guest basket). proxy.ts has already
 * tried the refresh token before this request, so a 401 here means the session is over: drop it
 * and make the same call as a guest.
 */
async function withCart(cartToken: string | null | undefined, call: CartCall): Promise<CartResult> {
  const { token, signedIn, headers } = await cartAuth(cartToken);
  try {
    const { data } = await call({ token, headers });
    return cartResult(data, signedIn, cartToken);
  } catch (error) {
    if (!signedIn || !(error instanceof ApiError) || error.status !== 401) throw error;
    await clearSessionToken();
    const guest: Record<string, string> = cartToken ? { "X-Cart-Token": cartToken } : {};
    const { data } = await call({ headers: guest });
    return cartResult(data, false, cartToken);
  }
}

export async function getCart(cartToken?: string | null): Promise<CartResult> {
  return withCart(cartToken, (auth) => apiClient.get<Envelope<ApiCart>>(endpoints.cart, { query: ALL, ...auth }));
}

export async function addCartItem(cartToken: string | null, variantId: string, quantity: number): Promise<CartResult> {
  return withCart(cartToken, (auth) => apiClient.post<Envelope<ApiCart>>(endpoints.cartItems, { variantId, quantity }, { query: ALL, ...auth }));
}

/** quantity 0 removes the line. At most 10 per item; the API answers 409 "Only 3 left in stock". */
export async function setCartItemQuantity(cartToken: string | null, variantId: string, quantity: number): Promise<CartResult> {
  return withCart(cartToken, (auth) => apiClient.patch<Envelope<ApiCart>>(endpoints.cartItem(variantId), { quantity }, { query: ALL, ...auth }));
}

export async function removeCartItem(cartToken: string | null, variantId: string): Promise<CartResult> {
  return withCart(cartToken, (auth) => apiClient.delete<Envelope<ApiCart>>(endpoints.cartItem(variantId), { query: ALL, ...auth }));
}

/** After sign-in: the guest basket joins the buyer's basket. */
export async function mergeGuestCart(cartToken: string, token?: string): Promise<void> {
  await apiClient.post(endpoints.cartMerge, { cartToken }, { token: token ?? (await buyerToken()) });
}

/* Checkout */

export type NewAddress = {
  countryCode: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  regionCode: string;
  cityId?: string;
  postalCode?: string;
};

export type CheckoutInput = { paymentMethod: PaymentMethod; email?: string } & (
  | { addressId: string; address?: undefined }
  | { address: NewAddress; addressId?: undefined }
);

type ApiPlacedOrder = {
  orderNumber: string;
  status: PlacedOrder["status"];
  currency: string;
  grandTotalMinor: number;
  payment: PlacedOrder["payment"];
  nextStep?: string;
  orderToken?: string | null;
};

/** The order address as POST /store/checkout takes it: no countryCode (the country goes as `market`). */
function checkoutAddress(a: NewAddress) {
  return { fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2, regionCode: a.regionCode, cityId: a.cityId, postalCode: a.postalCode };
}

/**
 * Signed in: Bearer token (saved addressId or a new address). Guest: X-Cart-Token, and email
 * plus a new address are required. Same idempotencyKey on a retry, so a network failure can't
 * create the order twice. Guests get an orderToken back that opens this order later.
 */
export async function placeOrder(input: CheckoutInput, idempotencyKey: string, cartToken: string | null, market: string): Promise<PlacedOrder> {
  const token = await getSessionToken();
  if (!token && !cartToken) throw new ApiError(422, "Your basket is empty");
  const body = input.address ? { ...input, address: checkoutAddress(input.address) } : input;
  const { data } = await apiClient.post<Envelope<ApiPlacedOrder>>(
    endpoints.checkout,
    { market, ...body },
    token ? { token, idempotencyKey } : { headers: { "X-Cart-Token": cartToken! }, idempotencyKey },
  );
  return {
    orderNumber: data.orderNumber,
    status: data.status,
    grandTotal: { amount: data.grandTotalMinor, currency: "PKR" },
    payment: data.payment,
    nextStep: data.nextStep,
    orderToken: data.orderToken ?? null,
  };
}

/**
 * Who may open an order: a token from the email link, then a guest token saved at checkout,
 * then the signed-in buyer. With none of them, 401 (the caller asks the shopper to sign in).
 * A wrong token gets 404 "Order not found" from the API.
 */
async function orderAuth(orderNumber: string, orderToken?: string | null): Promise<{ token?: string; headers?: Record<string, string> }> {
  const guestToken = orderToken || (await getOrderToken(orderNumber));
  if (guestToken) return { headers: { "X-Order-Token": guestToken } };
  return { token: await buyerToken() };
}

export async function confirmCodOrder(orderNumber: string, orderToken?: string | null): Promise<void> {
  await apiClient.post(endpoints.confirmCod(orderNumber), undefined, await orderAuth(orderNumber, orderToken));
}

export async function cancelOrder(orderNumber: string, reason: string, orderToken?: string | null): Promise<void> {
  await apiClient.post(endpoints.cancelOrder(orderNumber), { reason }, await orderAuth(orderNumber, orderToken));
}

/* Orders */

type ApiOrderSummary = { orderNumber: string; status: OrderSummary["status"]; placedAt: string; brands: number; total: ApiMoney };

type ApiOrder = {
  orderNumber: string;
  status: Order["status"];
  placedAt: string;
  paymentMethod: PaymentMethod;
  market: string;
  total: ApiMoney;
  delivery?: Partial<Order["delivery"]> | null;
  subOrders: {
    subOrderNumber: string;
    brand: string | { name: string };
    status: string;
    dispatchBy?: string | DateRange | null;
    deliveryRange?: DateRange | null;
    returnWindowEndsAt?: string | null;
    total: ApiMoney;
    items: { orderLineId: string; name: string; size?: string | null; color?: string | null; quantity: number; unitPrice: ApiMoney }[];
    tracking?: { courier: string; trackingNumber: string; url?: string | null; status: string; message?: string | null }[];
  }[];
};

export async function listOrders(page = 1, search?: string): Promise<Page<OrderSummary>> {
  const { data } = await apiClient.get<Envelope<ApiList<ApiOrderSummary>>>(endpoints.orders, {
    query: { page, limit: PAGE_SIZE, search },
    token: await buyerToken(),
  });
  return toPage(data, (o) => ({ ...o, total: money(o.total) }));
}

export async function getOrder(orderNumber: string, orderToken?: string | null): Promise<Order> {
  const { data: o } = await apiClient.get<Envelope<ApiOrder>>(endpoints.order(orderNumber), await orderAuth(orderNumber, orderToken));
  return {
    orderNumber: o.orderNumber,
    status: o.status,
    placedAt: o.placedAt,
    paymentMethod: o.paymentMethod,
    market: o.market,
    total: money(o.total),
    delivery: { name: "", city: "", region: "", country: "", ...o.delivery } as Order["delivery"],
    subOrders: o.subOrders.map((so) => ({
      subOrderNumber: so.subOrderNumber,
      brand: typeof so.brand === "string" ? so.brand : so.brand.name,
      status: so.status,
      dispatchBy: so.dispatchBy ?? undefined,
      deliveryRange: so.deliveryRange ?? undefined,
      returnWindowEndsAt: so.returnWindowEndsAt ?? undefined,
      total: money(so.total),
      items: so.items.map((i) => ({
        orderLineId: i.orderLineId,
        name: i.name,
        size: str(i.size),
        color: str(i.color),
        quantity: i.quantity,
        unitPrice: money(i.unitPrice),
      })),
      tracking: (so.tracking ?? []).map((t) => ({
        courier: t.courier,
        trackingNumber: t.trackingNumber,
        url: str(t.url),
        status: t.status,
        message: str(t.message),
      })),
    })),
  };
}

/* Wishlist */

type ApiWishlist = ApiList<ApiProduct & { path?: string; savedAt?: string }> & {
  productIds?: string[];
  unavailable?: (ApiProduct | string)[];
};

export type Wishlist = Page<ProductSummary> & { productIds: string[]; unavailable: string[] };

export async function getWishlist(page = 1): Promise<Wishlist> {
  const { data } = await apiClient.get<Envelope<ApiWishlist>>(endpoints.wishlist, {
    query: { ...ALL, page, limit: PAGE_SIZE },
    token: await buyerToken(),
  });
  return {
    ...toPage(data, toProduct),
    productIds: data.productIds ?? data.data.map((p) => p.id),
    unavailable: (data.unavailable ?? []).map((u) => (typeof u === "string" ? u : u.name)),
  };
}

type ApiWishlistIds = { productIds: string[]; count: number };

export async function addToWishlist(productId: string): Promise<string[]> {
  const { data } = await apiClient.post<Envelope<ApiWishlistIds>>(endpoints.wishlist, { productId }, { token: await buyerToken() });
  return data.productIds;
}

/** After sign-in: products saved as a guest (up to 200) go to the buyer's wishlist in one call. */
export async function syncWishlist(productIds: string[], token?: string): Promise<string[]> {
  const { data } = await apiClient.post<Envelope<ApiWishlistIds>>(
    endpoints.wishlist,
    { productIds: productIds.slice(0, 200) },
    { token: token ?? (await buyerToken()) },
  );
  return data.productIds;
}

export async function removeFromWishlist(productId: string): Promise<string[]> {
  const { data } = await apiClient.delete<Envelope<ApiWishlistIds>>(endpoints.wishlistItem(productId), { token: await buyerToken() });
  return data.productIds;
}

/* Addresses */

type ApiAddress = {
  id: string;
  label?: string | null;
  countryCode?: string | null;
  country?: { code?: string } | null;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  regionCode?: string | null;
  region?: { code?: string; name?: string } | null;
  cityId?: string | null;
  city?: { id?: string; name?: string } | string | null;
  postalCode?: string | null;
  isDefault?: boolean;
};

function toAddress(a: ApiAddress): SavedAddress {
  const city = typeof a.city === "string" ? { name: a.city } : (a.city ?? {});
  return {
    id: a.id,
    label: str(a.label),
    countryCode: a.countryCode ?? a.country?.code ?? "PK",
    fullName: a.fullName,
    phone: a.phone,
    line1: a.line1,
    line2: str(a.line2),
    regionCode: a.regionCode ?? a.region?.code ?? "",
    regionName: str(a.region?.name),
    cityId: a.cityId ?? ("id" in city ? city.id : undefined) ?? undefined,
    cityName: str(city.name),
    postalCode: str(a.postalCode),
    isDefault: Boolean(a.isDefault),
  };
}

export async function listAddresses(): Promise<SavedAddress[]> {
  const { data } = await apiClient.get<Envelope<ApiAddress[] | ApiList<ApiAddress>>>(endpoints.addresses, { token: await buyerToken() });
  return (Array.isArray(data) ? data : data.data).map(toAddress);
}

export async function saveAddress(input: AddressInput, id?: string): Promise<SavedAddress> {
  const token = await buyerToken();
  const body = { ...input, line2: input.line2 || undefined, postalCode: input.postalCode || undefined, label: input.label || undefined };
  const { data } = id
    ? await apiClient.put<Envelope<ApiAddress>>(endpoints.address(id), body, { token })
    : await apiClient.post<Envelope<ApiAddress>>(endpoints.addresses, body, { token });
  return toAddress(data);
}

export async function deleteAddress(id: string): Promise<void> {
  await apiClient.delete(endpoints.address(id), { token: await buyerToken() });
}

/** Public dropdown lists. Province code goes to regionCode; its id filters the cities. */
export async function listProvinces(countryCode = "PK"): Promise<Province[]> {
  const { data } = await apiClient.get<Envelope<ApiList<Province>>>(endpoints.provinces, { query: { countryCode, limit: 100 } });
  return data.data.map(({ id, code, name }) => ({ id, code, name }));
}

/** Only active cities (where we deliver) of one province. */
export async function listCities(regionId: string, search?: string): Promise<City[]> {
  const { data } = await apiClient.get<Envelope<ApiList<City>>>(endpoints.cities, {
    query: { regionId, isActive: true, search, limit: 100 },
  });
  return data.data.map(({ id, name, regionId: region }) => ({ id, name, regionId: region }));
}

/* Files */

export type UploadPurpose = "RETURN_EVIDENCE" | "PROFILE_IMAGE";

type UploadedFile = { fileId: string; key: string; url: string };

/**
 * POST /media/upload (buyer token, images only, up to 5). One file goes as `file`, more as `files`;
 * the response is always a list. Returns use `fileId` (photoFileIds), the profile uses `key` (profileImageKey).
 * Uploads stay temporary until the return or profile form that uses them is saved.
 */
export async function uploadFiles(files: File[], purpose: UploadPurpose): Promise<UploadedFile[]> {
  if (files.length === 0) return [];
  const form = new FormData();
  form.append("purpose", purpose);
  const field = files.length === 1 ? "file" : "files";
  for (const file of files) form.append(field, file);
  const { data } = await apiClient.post<Envelope<{ fileId?: string; key?: string; url?: string }[]>>(endpoints.mediaUpload, form, {
    token: await buyerToken(),
  });
  return (data ?? []).map((f) => ({ fileId: f.fileId ?? "", key: f.key ?? "", url: f.url ?? "" }));
}

/* Returns */

export type ReturnInput = {
  items: { orderLineId: string; quantity: number }[];
  reason: ReturnReason;
  details?: string;
  refundMethod: RefundMethod;
  photoFileIds: string[];
};

type ApiReturn = {
  caseNumber: string;
  orderNumber?: string | null;
  order?: { orderNumber?: string } | null;
  status: string;
  reason?: string | null;
  createdAt?: string | null;
  items?: { name?: string; quantity?: number; orderLine?: { name?: string } }[];
  refundAmount?: ApiMoney | null;
};

function toReturn(r: ApiReturn): ReturnCase {
  return {
    caseNumber: r.caseNumber,
    orderNumber: str(r.orderNumber) ?? str(r.order?.orderNumber),
    status: r.status,
    reason: str(r.reason),
    createdAt: str(r.createdAt),
    items: (r.items ?? []).map((i) => ({ name: i.name ?? i.orderLine?.name ?? "Item", quantity: i.quantity ?? 1 })),
    refund: opt(r.refundAmount),
  };
}

export async function createReturn(orderNumber: string, input: ReturnInput): Promise<ReturnCase> {
  const { data } = await apiClient.post<Envelope<ApiReturn>>(
    endpoints.returns(orderNumber),
    { ...input, details: input.details || undefined },
    { token: await buyerToken() },
  );
  return toReturn(data);
}

export async function listReturns(page = 1, status?: string): Promise<Page<ReturnCase>> {
  const { data } = await apiClient.get<Envelope<ApiList<ApiReturn>>>(endpoints.myReturns, {
    query: { page, limit: PAGE_SIZE, status },
    token: await buyerToken(),
  });
  return toPage(data, toReturn);
}

/* Profile */

type ApiProfile = {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  phone?: string | null;
  dateOfBirth?: string | null;
  gender?: Profile["gender"] | null;
  profileImageKey?: string | null;
  profileImage?: string | null;
  profileImageUrl?: string | null;
};

export async function getProfile(): Promise<Profile> {
  const { data: p } = await apiClient.get<Envelope<ApiProfile>>(endpoints.auth.me, { token: await buyerToken() });
  const [first = "", ...rest] = (p.fullName ?? "").split(" ");
  return {
    id: p.id,
    email: p.email,
    firstName: p.firstName ?? first,
    lastName: p.lastName ?? rest.join(" "),
    phone: str(p.phone),
    dateOfBirth: str(p.dateOfBirth)?.slice(0, 10),
    gender: p.gender ?? undefined,
    imageUrl: mediaUrl(p.profileImageUrl ?? p.profileImage ?? p.profileImageKey),
  };
}

export type ProfileInput = {
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string | null;
  gender?: Profile["gender"] | null;
  /** null removes the photo. */
  profileImageKey?: string | null;
};

/** Only the fields being changed. */
export async function updateProfile(input: ProfileInput): Promise<void> {
  await apiClient.patch(endpoints.auth.me, input, { token: await buyerToken() });
}

export async function requestAccountDeletion(reason?: string): Promise<void> {
  await apiClient.post(endpoints.deletionRequest, { reason: reason || undefined }, { token: await buyerToken() });
}
