"use client";

import { AnimatePresence, m } from "framer-motion";
import { useActionState, useState } from "react";
import { StarIcon } from "@/components/icons";
import { Button, Field, Input, Textarea } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { MyReview } from "@/types";
import { submitReviewAction, type ReviewFormState } from "../actions";

const LABELS = ["Poor", "Fair", "Good", "Very good", "Excellent"];

function StarPicker({ defaultValue, error }: { defaultValue?: number; error?: string }) {
  const [value, setValue] = useState(defaultValue ?? 0);
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Your rating</legend>
      <div className="flex items-center gap-3">
        <div className="flex" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((star) => (
            <label key={star} className="cursor-pointer p-0.5" onMouseEnter={() => setHover(star)}>
              <input
                type="radio"
                name="rating"
                value={star}
                checked={value === star}
                onChange={() => setValue(star)}
                aria-describedby={error ? "rating-error" : undefined}
                className="peer sr-only"
              />
              <span className="sr-only">
                {star} {star === 1 ? "star" : "stars"}
              </span>
              <StarIcon
                width={30}
                height={30}
                aria-hidden
                className={cn(
                  "rounded-sm transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-accent",
                  star <= shown ? "text-accent" : "text-line",
                )}
              />
            </label>
          ))}
        </div>
        <span className="text-sm text-muted">{shown ? LABELS[shown - 1] : ""}</span>
      </div>
      {error && (
        <p id="rating-error" role="alert" className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

type ReviewFormProps = {
  slug: string;
  /** The buyer's current review when editing; the form opens filled in. */
  initial?: MyReview;
  /** Editing: the form starts open and Cancel hands back to the review card. */
  onCancel?: () => void;
};

/** Write a review, or edit your own, for a signed-in buyer. Posts through a server action. */
export function ReviewForm({ slug, initial, onCancel }: ReviewFormProps) {
  const editing = Boolean(initial);
  const [open, setOpen] = useState(editing);
  const [state, formAction, pending] = useActionState<ReviewFormState, FormData>(submitReviewAction.bind(null, slug), null);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const values = state && !state.ok ? (state.values ?? {}) : {};
  const rating = Number(values.rating) || initial?.rating;

  if (state?.ok) {
    return (
      <p role="status" className="rounded-card bg-success/10 p-4 text-sm text-success">
        {state.message}
      </p>
    );
  }

  function cancel() {
    setOpen(false);
    onCancel?.();
  }

  return (
    <div>
      {!open && (
        <Button variant="secondary" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="review-form">
          Write a review
        </Button>
      )}
      <AnimatePresence initial={false}>
        {open && (
          <m.form
            id="review-form"
            action={formAction}
            noValidate
            initial={editing ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-5 rounded-card border border-line bg-surface p-5 md:p-6">
              <p className="font-display text-2xl">{editing ? "Edit your review" : "Write a review"}</p>
              {state && !state.ok && !state.fieldErrors && (
                <p role="alert" className="text-sm text-danger">
                  {state.error}
                </p>
              )}
              <StarPicker key={rating} defaultValue={rating} error={errors.rating} />
              <Field label="Title" name="title" error={errors.title}>
                <Input
                  name="title"
                  defaultValue={values.title ?? initial?.title}
                  maxLength={80}
                  required
                  placeholder="Sum it up in a few words"
                  error={errors.title}
                />
              </Field>
              <Field label="Your review" name="body" error={errors.body} hint="How was the fabric, fit and colour?">
                <Textarea name="body" defaultValue={values.body ?? initial?.body} maxLength={1000} required error={errors.body} />
              </Field>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={pending}>
                  {pending ? "Saving…" : editing ? "Save changes" : "Post review"}
                </Button>
                <Button variant="ghost" onClick={cancel} disabled={pending}>
                  Cancel
                </Button>
              </div>
            </div>
          </m.form>
        )}
      </AnimatePresence>
    </div>
  );
}
