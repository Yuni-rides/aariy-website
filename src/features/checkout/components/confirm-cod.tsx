"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { confirmCodAction, type ConfirmCodState } from "../actions";

/** "Confirm order" for cash on delivery; unconfirmed orders expire. */
export function ConfirmCodButton({ orderNumber, orderToken }: { orderNumber: string; orderToken?: string }) {
  const [state, formAction, pending] = useActionState<ConfirmCodState, FormData>(confirmCodAction, null);
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="orderNumber" value={orderNumber} />
      {orderToken && <input type="hidden" name="orderToken" value={orderToken} />}
      {state?.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" fullWidth disabled={pending}>
        {pending ? "Confirming…" : "Confirm order"}
      </Button>
    </form>
  );
}
