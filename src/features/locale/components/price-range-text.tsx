"use client";

import { formatPrice } from "@/lib/money";
import { useLocale } from "../store";

/**
 * Label for a price filter bucket. Buckets stay in PKR ("5000-10000") because the API's
 * minPrice / maxPrice are PKR; only the label is shown in the shopper's currency, rounded.
 */
export function PriceRangeText({ value }: { value: string }) {
  const { currency } = useLocale();
  const [min, max] = value.split("-").map((v) => (v ? Number(v) : undefined));
  const show = (major: number) => formatPrice({ amount: major * 100, currency: "PKR" }, { ...currency, decimals: 0 });
  if (min && max) return <>{`${show(min)} – ${show(max)}`}</>;
  if (max) return <>{`Under ${show(max)}`}</>;
  if (min) return <>{`Over ${show(min)}`}</>;
  return <>{value}</>;
}
