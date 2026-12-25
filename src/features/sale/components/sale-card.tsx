import Image from "@/components/ui/image";
import Link from "next/link";
import { Badge } from "@/components/ui";
import { routes } from "@/config/routes";
import type { Sale } from "@/types";
import { SaleCountdown } from "./sale-countdown";

/** One running sale on the Sale page: links to that sale's products. */
export function SaleCard({ sale }: { sale: Sale }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-card border border-line bg-surface">
      <div className="relative aspect-[2/1] bg-accent/10">
        {sale.image ? (
          <Image
            src={sale.image.url}
            alt={sale.image.alt}
            fill
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
            className="object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.03]"
          />
        ) : (
          <span aria-hidden className="absolute inset-0 flex items-center justify-center font-display text-5xl text-accent">
            -{sale.discountPercent}%
          </span>
        )}
        <Badge tone="accent" className="absolute left-3 top-3">
          Up to {sale.discountPercent}% off
        </Badge>
      </div>
      <div className="flex flex-col gap-1 p-4">
        <h2 className="font-medium">
          <Link href={routes.sale(sale.slug)} className="after:absolute after:inset-0">
            {sale.name}
          </Link>
        </h2>
        {sale.description && sale.description !== sale.name && <p className="text-sm text-muted">{sale.description}</p>}
        <SaleCountdown endsAt={sale.endsAt} className="text-xs font-medium text-accent" />
      </div>
    </article>
  );
}
