"use client";

import type { ReactNode } from "react";
import { PriceText } from "@/features/locale/components/price-text";
import { useLocale } from "@/features/locale/store";
import type { Cart } from "@/types";

/** Totals exactly as the API priced them; nothing is added up here. */
export function CartSummary({ cart, action, chargeNote = true }: { cart: Cart; action?: ReactNode; chargeNote?: boolean }) {
  const { totals } = cart;
  const { currency } = useLocale();
  const rows = [
    { label: "Items", value: totals.items },
    { label: "Delivery", value: totals.delivery, free: true },
    { label: "Other charges", value: totals.surcharges, optional: true },
    { label: "Tax", value: totals.tax, optional: true },
    { label: "Duties", value: totals.duties, optional: true },
  ].filter((r) => !r.optional || r.value.amount > 0);

  return (
    <div className="flex flex-col gap-4 rounded-card border border-line bg-surface p-6">
      <h2 className="font-display text-2xl">Order summary</h2>
      <dl className="flex flex-col gap-2 text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between">
            <dt className="text-muted">{r.label}</dt>
            <dd>{r.free && r.value.amount === 0 ? "Free" : <PriceText value={r.value} />}</dd>
          </div>
        ))}
        <div className="mt-2 flex justify-between border-t border-line pt-4 text-base font-medium">
          <dt>Total</dt>
          <dd>
            <PriceText value={totals.grandTotal} />
          </dd>
        </div>
      </dl>
      {cart.problems.length > 0 && (
        <ul role="alert" className="flex flex-col gap-1 rounded-md bg-danger/5 p-3 text-xs text-danger">
          {cart.problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      {action}
      {/* Checkout leaves this out. */}
      {chargeNote && (
        <p className="text-center text-xs text-muted">
          {currency.code !== "PKR" && "Prices in other currencies are approximate. "}You will be charged in PKR.
        </p>
      )}
    </div>
  );
}
