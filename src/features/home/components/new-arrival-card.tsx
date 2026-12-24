import Image from "@/components/ui/image";
import Link from "next/link";
import { CartIcon, StarIcon } from "@/components/icons";
import { routes } from "@/config/routes";
import { PriceText } from "@/features/locale/components/price-text";
import { WishlistButton } from "@/features/wishlist/components/wishlist-button";
import type { ProductSummary } from "@/types";

export function NewArrivalCard({ product }: { product: ProductSummary }) {
  const href = routes.product(product.slug);
  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-square shrink-0 overflow-hidden rounded-[0.3125rem] bg-subtle">
        <Image
          src={product.image.url}
          alt={product.image.alt}
          fill
          sizes="(min-width: 768px) 13rem, 11rem"
          className="object-cover object-top transition-transform duration-700 ease-out-soft group-hover:scale-105"
        />
        {/* Percent from the API's running sale; the price is already discounted. */}
        {product.sale && (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-accent-ink">
            -{product.sale.percent}%
          </span>
        )}
        {/* Saves to /store/wishlist when signed in; guests keep it in the browser until they sign in. */}
        <WishlistButton product={product} className="absolute right-1 top-1 size-7" />
      </div>

      <p className="mt-3 truncate text-[0.6875rem] uppercase tracking-wider text-muted">{product.brand.name}</p>
      <h3 className="mt-1 line-clamp-3 shrink-0 text-sm leading-snug transition-colors group-hover:text-accent lg:line-clamp-2">
        <Link href={href} title={product.name} className="after:absolute after:inset-0">
          {product.name}
        </Link>
      </h3>
      {product.rating && (
        <p className="mt-1 flex items-center gap-1 text-xs text-muted">
          <StarIcon width={14} height={14} className="text-accent" />
          {product.rating.average}
          <span>({product.rating.count})</span>
          <span className="sr-only">reviews</span>
        </p>
      )}

      {/* At the bottom of the card, so prices line up across a row whatever the name's length. */}
      <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
          <span className={product.compareAtPrice ? "text-[0.9375rem] font-medium text-accent" : "text-[0.9375rem] font-medium"}>
            <span className="sr-only">{product.compareAtPrice ? "Sale price " : "Price "}</span>
            <PriceText value={product.price} />
          </span>
          {product.compareAtPrice && product.compareAtPrice.amount > product.price.amount && (
            <s className="text-xs text-muted">
              <span className="sr-only">Original price </span>
              <PriceText value={product.compareAtPrice} />
            </s>
          )}
        </p>
        <Link
          href={href}
          aria-label={`Choose a size for ${product.name}`}
          className="relative z-10 inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-ink hover:text-ink"
        >
          <CartIcon width={16} height={16} />
        </Link>
      </div>
    </article>
  );
}
