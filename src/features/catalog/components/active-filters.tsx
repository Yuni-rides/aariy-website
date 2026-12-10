import Link from "next/link";
import { CloseIcon } from "@/components/icons";
import { PriceRangeText } from "@/features/locale/components/price-range-text";
import { toArray } from "@/lib/utils";
import { buildQuery, hasActiveFilters, type SearchParams } from "../lib/filters";

/**
 * Removable chips for the current filters. Plain links: no client JS.
 * `lockCollection`: the collection is picked by tabs on the page, so it gets no chip and "Clear all" keeps it.
 */
export function ActiveFilters({
  basePath,
  params,
  lockCollection = false,
}: {
  basePath: string;
  params: SearchParams;
  lockCollection?: boolean;
}) {
  if (!hasActiveFilters(params)) return null;

  const sizes = toArray(params.size);
  const price = typeof params.price === "string" ? params.price : undefined;
  const collection = typeof params.collection === "string" ? params.collection : undefined;
  const chips = [
    ...(collection && !lockCollection
      ? [{ label: collection.replace(/-/g, " "), href: basePath + buildQuery(params, { collection: undefined, page: undefined }) }]
      : []),
    ...sizes.map((s) => ({
      label: `Size ${s}`,
      href: basePath + buildQuery(params, { size: sizes.filter((x) => x !== s), page: undefined }),
    })),
    ...(price
      ? [{ label: <PriceRangeText value={price} />, href: basePath + buildQuery(params, { price: undefined, page: undefined }) }]
      : []),
  ];

  if (chips.length === 0) return null;

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <Link
          key={chip.href}
          href={chip.href}
          scroll={false}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs capitalize hover:border-ink"
        >
          {chip.label}
          <CloseIcon width={12} height={12} />
          <span className="sr-only">Remove filter</span>
        </Link>
      ))}
      <Link
        href={basePath + buildQuery({ q: params.q, collection: lockCollection ? collection : undefined })}
        scroll={false}
        className="text-xs underline underline-offset-4 hover:text-accent"
      >
        Clear all
      </Link>
    </div>
  );
}
