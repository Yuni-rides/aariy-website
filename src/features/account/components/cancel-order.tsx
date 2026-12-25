"use client";

import { useActionState, useState } from "react";
import { Button, Field, Textarea } from "@/components/ui";
import { cancelOrderAction, type CancelState } from "../actions";

/** Cancel before dispatch; the API wants a reason of at least 3 characters. */
export function CancelOrder({
  orderNumber,
  orderToken,
  publicPage = false,
}: {
  orderNumber: string;
  /** Guests: the token from the email link. */
  orderToken?: string;
  /** On /orders/[orderNumber] rather than the account pages; the action returns there. */
  publicPage?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<CancelState, FormData>(cancelOrderAction, null);

  if (!open) {
    return (
      <Button variant="link" size="sm" onClick={() => setOpen(true)} className="text-danger">
        Cancel order
      </Button>
    );
  }

  return (
    <form action={formAction} className="flex w-full flex-col gap-3 rounded-card border border-danger/30 bg-danger/5 p-4">
      <input type="hidden" name="orderNumber" value={orderNumber} />
      {orderToken && <input type="hidden" name="orderToken" value={orderToken} />}
      {publicPage && <input type="hidden" name="publicPage" value="1" />}
      <Field label="Why are you cancelling?" name="reason" error={state?.error}>
        <Textarea name="reason" required minLength={3} maxLength={500} className="min-h-20" error={state?.error} />
      </Field>
      <div className="flex gap-3">
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>
          {pending ? "Cancelling…" : "Cancel this order"}
        </Button>
        <Button variant="link" size="sm" onClick={() => setOpen(false)}>
          Keep order
        </Button>
      </div>
    </form>
  );
}
