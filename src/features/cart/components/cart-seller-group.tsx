"use client";

import { PriceText } from "@/features/locale/components/price-text";
import { formatShortDate } from "@/lib/date";
import type { CartSellerGroup as Group, DateRange } from "@/types";
import { CartLineItem } from "./cart-line-item";

const span = (r: DateRange) => (r.from === r.to ? formatShortDate(r.from) : `${formatShortDate(r.from)} – ${formatShortDate(r.to)}`);

/** One box per brand, as the API groups the basket. */
export function CartSellerGroup({ group }: { group: Group }) {
  return (
    <section className="rounded-card border border-line bg-surface px-5">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-4">
        <div>
          <h2 className="text-sm">
            Shipped by <span className="font-medium">{group.brand.name}</span>
          </h2>
          {group.delivery && <p className="text-xs text-muted">Arrives {span(group.delivery)}</p>}
        </div>
        <p className="text-xs text-muted">
          Subtotal <PriceText value={group.subtotal} />
        </p>
      </header>
      <ul className="divide-y divide-line">
        {group.lines.map((line) => (
          <CartLineItem key={line.variantId} line={line} />
        ))}
      </ul>
      {group.charges.length > 0 && (
        <dl className="flex flex-col gap-1 border-t border-line py-3 text-xs text-muted">
          {group.charges.map((c) => (
            <div key={c.kind + c.label} className="flex justify-between">
              <dt>{c.label}</dt>
              <dd>
                <PriceText value={c.amount} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
