"use client";

import { useFormatPrice } from "@/features/locale/store";
import { discountPercent } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Money } from "@/types";

type PriceProps = {
  price: Money;
  compareAt?: Money;
  /**
   * The "-N%" tag. A running sale passes its own percent from the API (the price is already
   * discounted, so nothing is recalculated); null hides the tag (the card shows it as a badge).
   * Left out: worked out from compareAt, for a brand's own markdowns.
   */
  percent?: number | null;
  className?: string;
  size?: "sm" | "lg";
};

export function Price({ price, compareAt, percent, className, size = "sm" }: PriceProps) {
  const formatPrice = useFormatPrice();
  const struck = compareAt && compareAt.amount > price.amount ? compareAt : undefined;
  const off = percent === undefined ? discountPercent(price, compareAt) : percent;
  const onSale = Boolean(struck || off);
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2", size === "lg" ? "text-xl" : "text-sm", className)}>
      <span className={cn("font-medium", onSale && "text-accent")}>
        <span className="sr-only">{onSale ? "Sale price " : "Price "}</span>
        {formatPrice(price)}
      </span>
      {struck && (
        <s className="text-muted">
          <span className="sr-only">Original price </span>
          {formatPrice(struck)}
        </s>
      )}
      {off ? <span className="text-xs font-medium text-accent">-{off}%</span> : null}
    </p>
  );
}
