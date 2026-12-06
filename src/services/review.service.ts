import { cacheLife, cacheTag } from "next/cache";
import { useMockAuth, useMockBrands, useMockCollections, useMocks } from "@/config/env";
import { ApiError, apiClient, cacheTags, endpoints } from "@/lib/api";
import { getSessionToken } from "@/lib/session";
import * as mock from "@/mocks/handlers";
import type { MyReview, ProductReview, ReviewInput, ReviewPage, ReviewQuery, ReviewRating } from "@/types";
import { getCurrentCustomer } from "./auth.service";
import { apiErrorMessage } from "./seller.service";

/**
 * Product reviews.
 *   GET    /store/products/:slug/reviews  public list; with a buyer token it also returns myReview
 *   POST   /store/products/:slug/reviews  write, or update the buyer's own review (buyer token)
 *   DELETE /store/products/:slug/reviews  delete the buyer's own review (buyer token)
 * Sample (mock) products keep their sample reviews; live products use the API.
 */

const PAGE_SIZE = 10;

const EMPTY: ReviewPage = {
  items: [],
  page: 1,
  total: 0,
  totalPages: 1,
  summary: { average: 0, count: 0, distribution: [0, 0, 0, 0, 0] },
};

type Envelope<T> = { status: boolean; code: string; message: string; data: T };

type ApiReview = {
  id: string;
  rating: number;
  title?: string | null;
  body?: string | null;
  createdAt: string;
  // The author's display name; the exact field isn't documented yet, so the likely ones are read.
  authorName?: string | null;
  customerName?: string | null;
  author?: { name?: string | null } | string | null;
  customer?: { name?: string | null; firstName?: string | null } | null;
  isVerifiedPurchase?: boolean;
  verifiedPurchase?: boolean;
};

type ApiReviewList = {
  data: ApiReview[];
  meta: { page: number; limit: number; total: number };
  summary: { average: number; count: number; stars: Record<"1" | "2" | "3" | "4" | "5", number> };
  myReview: ApiReview | null;
};

/** Sample products (and everything while the catalogue is fully mocked) use the in-memory reviews. */
function usesSampleReviews(slug: string): boolean {
  if (!useMocks) return false;
  const liveProducts = !useMockBrands || !useMockCollections;
  return !liveProducts || mock.getProduct(slug) !== null;
}

/** Signing in through the mock (AUTH_SOURCE=mock) gives no token the API accepts. */
function canUseApiAsBuyer(): boolean {
  return !useMockAuth;
}

const toRating = (n: number) => Math.min(5, Math.max(1, Math.round(n))) as ReviewRating;

function authorOf(r: ApiReview): string {
  const author = typeof r.author === "string" ? r.author : r.author?.name;
  return r.authorName || r.customerName || author || r.customer?.name || r.customer?.firstName || "Aariee shopper";
}

function toReview(r: ApiReview): ProductReview {
  return {
    id: r.id,
    authorName: authorOf(r),
    rating: toRating(r.rating),
    title: r.title || undefined,
    body: r.body || undefined,
    verifiedPurchase: Boolean(r.isVerifiedPurchase ?? r.verifiedPurchase),
    createdAt: r.createdAt,
  };
}

function toMyReview(r: ApiReview): MyReview {
  return { id: r.id, rating: toRating(r.rating), title: r.title || undefined, body: r.body || undefined };
}

function toReviewPage(list: ApiReviewList): ReviewPage {
  const { stars } = list.summary;
  return {
    items: list.data.map(toReview),
    page: list.meta.page,
    total: list.meta.total,
    totalPages: Math.max(1, Math.ceil(list.meta.total / list.meta.limit)),
    summary: {
      average: list.summary.average,
      count: list.summary.count,
      distribution: [stars["1"] ?? 0, stars["2"] ?? 0, stars["3"] ?? 0, stars["4"] ?? 0, stars["5"] ?? 0],
    },
  };
}

function listQuery(query: ReviewQuery) {
  return { page: query.page ?? 1, limit: query.pageSize ?? PAGE_SIZE, sort: query.sort ?? "newest", rating: query.rating };
}

/** Public list, cached per product. Writing or deleting expires the product's reviews tag. */
export async function getProductReviews(slug: string, query: ReviewQuery = {}): Promise<ReviewPage> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.reviews(slug));
  if (usesSampleReviews(slug)) return mock.listProductReviews(slug, query) ?? EMPTY;
  try {
    const { data } = await apiClient.get<Envelope<ApiReviewList>>(endpoints.productReviews(slug), {
      query: listQuery(query),
    });
    return toReviewPage(data);
  } catch (error) {
    // A product missing from the API has no reviews; the product page shows its own 404.
    if (error instanceof ApiError && error.status === 404) return EMPTY;
    throw error;
  }
}

/** What the "Write a review" block shows. Per-user: call inside <Suspense>. */
export type ReviewEligibility = { state: "signed-out" } | { state: "can-review"; myReview: MyReview | null };

export async function getReviewEligibility(slug: string): Promise<ReviewEligibility> {
  const customer = await getCurrentCustomer();
  if (!customer) return { state: "signed-out" };
  if (usesSampleReviews(slug)) return { state: "can-review", myReview: mock.getOwnProductReview(slug, customer.id) };
  if (!canUseApiAsBuyer()) return { state: "can-review", myReview: null };
  try {
    // limit=1: only myReview is needed. Not cached, it belongs to this buyer.
    const { data } = await apiClient.get<Envelope<ApiReviewList>>(endpoints.productReviews(slug), {
      query: { page: 1, limit: 1 },
      token: await getSessionToken(),
      cache: "no-store",
    });
    return { state: "can-review", myReview: data.myReview ? toMyReview(data.myReview) : null };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return { state: "signed-out" };
    return { state: "can-review", myReview: null };
  }
}

export class ReviewError extends Error {
  constructor(
    public code: "signed-out" | "failed",
    /** The API's own message, e.g. why this buyer can't review the product. */
    public apiMessage?: string,
  ) {
    super(code);
    this.name = "ReviewError";
  }
}

function toReviewError(error: unknown): ReviewError {
  if (error instanceof ApiError && error.status === 401) return new ReviewError("signed-out");
  return new ReviewError("failed", apiErrorMessage(error));
}

/** Writes the buyer's review, or updates it if they already have one. */
export async function saveProductReview(slug: string, input: ReviewInput): Promise<{ updated: boolean }> {
  const customer = await getCurrentCustomer();
  if (!customer) throw new ReviewError("signed-out");
  if (usesSampleReviews(slug)) return { updated: mock.saveProductReview(slug, customer, input).updated };
  if (!canUseApiAsBuyer()) throw new ReviewError("failed", "Sign in with your email to review this product.");
  const token = await getSessionToken();
  const before = await getReviewEligibility(slug);
  try {
    // Only the fields the API takes: no size.
    await apiClient.post(endpoints.productReviews(slug), { rating: input.rating, title: input.title, body: input.body }, { token });
  } catch (error) {
    throw toReviewError(error);
  }
  return { updated: before.state === "can-review" && before.myReview !== null };
}

export async function deleteProductReview(slug: string): Promise<void> {
  const customer = await getCurrentCustomer();
  if (!customer) throw new ReviewError("signed-out");
  if (usesSampleReviews(slug)) {
    mock.deleteProductReview(slug, customer.id);
    return;
  }
  if (!canUseApiAsBuyer()) throw new ReviewError("failed");
  try {
    await apiClient.delete(endpoints.productReviews(slug), { token: await getSessionToken() });
  } catch (error) {
    throw toReviewError(error);
  }
}
