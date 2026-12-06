"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import type { MyReview } from "@/types";
import { deleteReviewAction } from "../actions";
import { RatingStars } from "./rating-stars";
import { ReviewForm } from "./review-form";

/** The signed-in buyer's own review, with Edit (same form, filled in) and Delete (asks first). */
export function OwnReview({ slug, review }: { slug: string; review: MyReview }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  if (editing) return <ReviewForm slug={slug} initial={review} onCancel={() => setEditing(false)} />;

  function remove() {
    setError(undefined);
    startTransition(async () => {
      const res = await deleteReviewAction(slug);
      // On success the page re-renders without the review, replacing this card.
      if (!res.ok) {
        setError(res.error);
        setConfirming(false);
      }
    });
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-3 rounded-card border border-line bg-surface p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">Your review</p>
      <RatingStars value={review.rating} size={16} />
      {review.title && <p className="font-medium">{review.title}</p>}
      {review.body && <p className="text-sm leading-relaxed text-ink/80">{review.body}</p>}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {confirming ? (
        <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Confirm delete">
          <p className="text-sm">Delete your review? This can&apos;t be undone.</p>
          <Button size="sm" onClick={remove} disabled={pending}>
            {pending ? "Deleting…" : "Yes, delete"}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
            Keep it
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
            Edit
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
            Delete
          </Button>
        </div>
      )}
    </div>
  );
}
