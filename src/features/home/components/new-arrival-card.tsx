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
    <article className="group relative">
      <div className="relative aspect-square overflow-hidden rounded-[0.3125rem] bg-subtle">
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

      <div className="mt-2.5 flex items-center gap-2">
        <p className="flex flex-wrap items-baseline gap-x-1.5">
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
        {product.rating && (
          <p className="flex items-center gap-1 text-xs text-muted">
            <StarIcon width={14} height={14} className="text-accent" />
            {product.rating.average}
            <span>({product.rating.count})</span>
            <span className="sr-only">reviews</span>
          </p>
        )}
        <Link
          href={href}
          aria-label={`Choose a size for ${product.name}`}
          className="relative z-10 ml-auto inline-flex size-7 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-ink hover:text-ink"
        >
          <CartIcon width={14} height={14} />
        </Link>
      </div>

      <h3 className="mt-1.5 truncate text-xs">
        <Link href={href} className="after:absolute after:inset-0">
          {product.brand.name} {product.name}
        </Link>
      </h3>
    </article>
  );
}
