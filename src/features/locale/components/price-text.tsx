"use client";

import { useFormatPrice } from "../store";
import type { Money } from "@/types";

/** One price in the shopper's currency. Server components use this instead of calling formatPrice. */
export function PriceText({ value }: { value: Money }) {
  return <>{useFormatPrice()(value)}</>;
}
