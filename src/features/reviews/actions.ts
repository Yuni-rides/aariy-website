"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { cacheTags } from "@/lib/api";
import { formValues, toFieldErrors } from "@/lib/validation";
import { ReviewError, deleteProductReview, getProductReviews, saveProductReview } from "@/services";
import type { ActionResult, ReviewPage, ReviewQuery, ReviewRating } from "@/types";

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Choose a star rating").max(5, "Choose a star rating"),
  title: z.string().trim().min(3, "Add a short title").max(80, "Keep the title under 80 characters"),
  body: z
    .string()
    .trim()
    .min(10, "Tell other shoppers a little more (at least 10 characters)")
    .max(1000, "Keep your review under 1000 characters"),
});

export type ReviewFormState = ActionResult | null;

function errorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ReviewError)) return fallback;
  if (error.code === "signed-out") return "Please sign in to review this product.";
  return error.apiMessage ?? fallback;
}

/** The writer sees the change (and the new average) on the next render, not a cached page. */
function expireReviews(slug: string) {
  updateTag(cacheTags.reviews(slug));
  updateTag(cacheTags.product(slug));
  updateTag(cacheTags.products);
}

/** Write or edit the buyer's review (the API updates an existing one). Bound to the product slug. */
export async function submitReviewAction(slug: string, _prev: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  const parsed = reviewSchema.safeParse({
    rating: formData.get("rating") ?? 0,
    title: formData.get("title") ?? "",
    body: formData.get("body") ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please check the highlighted fields.",
      fieldErrors: toFieldErrors(parsed.error),
      values: formValues(formData),
    };
  }

  let updated: boolean;
  try {
    ({ updated } = await saveProductReview(slug, {
      rating: parsed.data.rating as ReviewRating,
      title: parsed.data.title,
      body: parsed.data.body,
    }));
  } catch (error) {
    return { ok: false, error: errorMessage(error, "We couldn't save your review. Please try again."), values: formValues(formData) };
  }

  expireReviews(slug);
  return { ok: true, data: undefined, message: updated ? "Your review has been updated." : "Thanks! Your review is now live." };
}

export type DeleteReviewResult = { ok: true } | { ok: false; error: string };

/** Delete the buyer's own review of this product. */
export async function deleteReviewAction(slug: string): Promise<DeleteReviewResult> {
  try {
    await deleteProductReview(slug);
  } catch (error) {
    return { ok: false, error: errorMessage(error, "We couldn't delete your review. Please try again.") };
  }
  expireReviews(slug);
  return { ok: true };
}

/** Sort, star filter and "Show more" in the review list. Public data, read from the cache. */
export async function loadReviewsAction(slug: string, query: ReviewQuery): Promise<ReviewPage> {
  const safe: ReviewQuery = {
    sort: query.sort && ["newest", "highest", "lowest"].includes(query.sort) ? query.sort : "newest",
    rating: query.rating && query.rating >= 1 && query.rating <= 5 ? query.rating : undefined,
    page: Math.max(1, Math.floor(query.page ?? 1)),
  };
  return getProductReviews(slug, safe);
}
