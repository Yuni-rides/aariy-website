"use client";

import Image from "@/components/ui/image";
import Link from "next/link";
import { routes } from "@/config/routes";
import { PriceText } from "@/features/locale/components/price-text";
import type { CartLine } from "@/types";
import { useCartStore } from "../store/cart-store";

const PLACEHOLDER = "/images/placeholder-product.svg";
/** The API allows at most 10 of one item. */
const MAX_PER_ITEM = 10;

export function CartLineItem({ line }: { line: CartLine }) {
  const setQuantity = useCartStore((s) => s.setQuantity);
  const remove = useCartStore((s) => s.remove);
  const image = useCartStore((s) => s.images[line.variantId]);
  const busy = useCartStore((s) => s.busy === line.variantId);
  const max = Math.min(line.available, MAX_PER_ITEM);
  const details = [line.size && `Size ${line.size}`, line.color].filter(Boolean).join(" · ");

  return (
    <li className="flex gap-4 py-5" aria-busy={busy}>
      <Link href={routes.product(line.productSlug)} className="relative aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-md bg-subtle">
        <Image src={image?.url ?? PLACEHOLDER} alt={image?.alt ?? line.name} fill sizes="96px" className="object-cover" />
      </Link>
      <div className="flex flex-1 flex-col gap-1">
        <div className="flex justify-between gap-4">
          <Link href={routes.product(line.productSlug)} className="text-sm font-medium hover:text-accent">
            {line.name}
          </Link>
          <p className="text-right text-sm font-medium">
            <PriceText value={line.lineTotal} />
            {line.regularPrice && (
              <s className="block text-xs font-normal text-muted">
                <span className="sr-only">Was </span>
                <PriceText value={{ ...line.regularPrice, amount: line.regularPrice.amount * line.quantity }} />
              </s>
            )}
          </p>
        </div>
        {details && <p className="text-xs text-muted">{details}</p>}
        {line.available <= 3 && line.available > 0 && <p className="text-xs text-warning">Only {line.available} left</p>}
        {line.available === 0 && <p className="text-xs text-danger">Out of stock</p>}
        <div className="mt-auto flex items-center justify-between pt-3">
          <div className="flex items-center rounded-md border border-line" role="group" aria-label={`Quantity for ${line.name}`}>
            <button
              type="button"
              className="size-9 text-lg hover:bg-subtle disabled:opacity-40"
              aria-label="Decrease quantity"
              disabled={busy}
              onClick={() => setQuantity(line.variantId, line.quantity - 1)}
            >
              −
            </button>
            <span className="w-8 text-center text-sm" aria-live="polite">
              {line.quantity}
            </span>
            <button
              type="button"
              className="size-9 text-lg hover:bg-subtle disabled:opacity-40"
              aria-label="Increase quantity"
              disabled={busy || line.quantity >= max}
              onClick={() => setQuantity(line.variantId, line.quantity + 1)}
            >
              +
            </button>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => remove(line.variantId)}
            className="text-xs underline underline-offset-4 hover:text-danger disabled:opacity-40"
          >
            Remove
          </button>
        </div>
      </div>
    </li>
  );
}
