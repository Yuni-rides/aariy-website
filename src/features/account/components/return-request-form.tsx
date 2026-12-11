"use client";

import { useActionState } from "react";
import { Button, ButtonLink, Field, Select, Textarea } from "@/components/ui";
import { routes } from "@/config/routes";
import { formatDate } from "@/lib/date";
import type { Order } from "@/types";
import { requestReturnAction, type ReturnState } from "../actions";
import { canReturn } from "../lib/order-status";

const REASONS = [
  { value: "WRONG_SIZE", label: "Wrong size" },
  { value: "DAMAGED", label: "Damaged or faulty" },
  { value: "NOT_AS_DESCRIBED", label: "Not as described" },
  { value: "OTHER", label: "Other" },
];

const REFUNDS = [
  { value: "ORIGINAL_CARD", label: "Back to my card", cardOnly: true },
  { value: "BANK_TRANSFER", label: "Bank transfer", cardOnly: false },
  { value: "WALLET", label: "Aariy wallet credit", cardOnly: false },
];

export function ReturnRequestForm({ order }: { order: Order }) {
  const [state, formAction, pending] = useActionState<ReturnState, FormData>(requestReturnAction, null);
  const open = order.subOrders.filter((so) => canReturn(so.returnWindowEndsAt));
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const refunds = REFUNDS.filter((r) => !r.cardOnly || order.paymentMethod === "CARD");

  if (state?.ok) {
    return (
      <div role="status" className="flex flex-col items-start gap-4 rounded-card border border-line bg-surface p-6">
        <p className="font-display text-2xl">Return requested</p>
        <p className="text-sm text-muted">
          Reference <strong className="text-ink">{state.data.caseNumber}</strong>. Our team will review it with the brand and
          keep you updated.
        </p>
        <div className="flex gap-3">
          <ButtonLink href={routes.returns()}>My returns</ButtonLink>
          <ButtonLink href={routes.order(order.orderNumber)} variant="secondary">
            Back to order
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (open.length === 0) {
    return <p className="rounded-card border border-line bg-surface p-6 text-sm text-muted">The return window for this order has closed.</p>;
  }

  return (
    <form action={formAction} className="flex flex-col gap-6 rounded-card border border-line bg-surface p-6" noValidate>
      <input type="hidden" name="orderNumber" value={order.orderNumber} />
      {state && !state.ok && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}

      <fieldset>
        <legend className="mb-3 text-sm font-medium">Which items?</legend>
        <div className="flex flex-col gap-4">
          {open.map((so) => (
            <div key={so.subOrderNumber}>
              <p className="mb-2 text-xs text-muted">
                {so.brand} · returns until {formatDate(so.returnWindowEndsAt!)}
              </p>
              <ul className="flex flex-col gap-2">
                {so.items.map((item) => (
                  <li key={item.orderLineId}>
                    <label className="flex cursor-pointer items-center gap-4 rounded-md border border-line p-3 has-[:checked]:border-ink">
                      <input type="checkbox" name="orderLineId" value={item.orderLineId} className="accent-accent" />
                      <span className="flex-1 text-sm">
                        {item.name}
                        <span className="block text-xs text-muted">{[item.size && `Size ${item.size}`, item.color].filter(Boolean).join(" · ")}</span>
                      </span>
                      {item.quantity > 1 && (
                        <select
                          name={`quantity-${item.orderLineId}`}
                          aria-label={`How many of ${item.name}`}
                          defaultValue={item.quantity}
                          className="h-9 rounded-md border border-line bg-surface px-2 text-sm"
                        >
                          {Array.from({ length: item.quantity }, (_, i) => i + 1).map((n) => (
                            <option key={n} value={n}>
                              {n}
                            </option>
                          ))}
                        </select>
                      )}
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {errors.items && (
          <p role="alert" className="mt-2 text-xs text-danger">
            {errors.items}
          </p>
        )}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Reason" name="reason" error={errors.reason}>
          <Select name="reason" defaultValue="" error={errors.reason}>
            <option value="" disabled>
              Select a reason
            </option>
            {REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Refund to" name="refundMethod" error={errors.refundMethod}>
          <Select name="refundMethod" defaultValue={refunds[0].value} error={errors.refundMethod}>
            {refunds.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Details (optional)" name="details" error={errors.details}>
        <Textarea name="details" maxLength={2000} error={errors.details} />
      </Field>

      <Field label="Photos (optional, up to 3)" name="photos" error={errors.photos} hint="Images under 4 MB each, e.g. the damage or the size label.">
        <input
          id="photos"
          name="photos"
          type="file"
          accept="image/*"
          multiple
          className="text-sm file:mr-3 file:rounded-md file:border file:border-line file:bg-subtle file:px-3 file:py-2 file:text-sm"
        />
      </Field>

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Submitting…" : "Submit return request"}
      </Button>
    </form>
  );
}
