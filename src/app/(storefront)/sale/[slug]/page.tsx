import { Suspense } from "react";
import { Badge, ButtonLink, EmptyState, Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { CollectionHeader, ProductListing, ProductListingSkeleton, hasActiveFilters } from "@/features/catalog";
import { SaleCountdown } from "@/features/sale";
import { buildMetadata } from "@/lib/seo";
import { getSaleBySlug } from "@/services";

export async function generateMetadata({ params, searchParams }: PageProps<"/sale/[slug]">) {
  const { slug } = await params;
  const sale = await getSaleBySlug(slug);
  return buildMetadata({
    title: sale?.name ?? "Sale ended",
    description: sale?.description ?? (sale ? `Up to ${sale.discountPercent}% off.` : undefined),
    path: routes.sale(slug),
    noIndex: !sale || hasActiveFilters(await searchParams),
  });
}

/** One sale: its header (GET /store/sales/:slug) and products (GET /store/products?sale=<slug>). */
async function SaleContent({ params, searchParams }: PageProps<"/sale/[slug]">) {
  const { slug } = await params;
  const sale = await getSaleBySlug(slug);

  // The API answers 404 "This sale is not running" once it has ended or been switched off.
  if (!sale) {
    return (
      <div className="container-site py-12">
        <EmptyState
          title="This sale has ended"
          description="The offer is no longer running. Have a look at the sales that are on now."
          action={<ButtonLink href={routes.sales()}>See current sales</ButtonLink>}
        />
      </div>
    );
  }

  return (
    <>
      <CollectionHeader
        title={sale.name}
        description={sale.description && sale.description !== sale.name ? sale.description : undefined}
        breadcrumbs={[
          { name: "Home", href: routes.home() },
          { name: "Sale", href: routes.sales() },
          { name: sale.name, href: routes.sale(sale.slug) },
        ]}
      />
      <div className="container-site -mt-4 mb-8 flex flex-wrap items-center gap-3 md:-mt-8">
        <Badge tone="accent">Up to {sale.discountPercent}% off</Badge>
        <SaleCountdown endsAt={sale.endsAt} className="text-sm font-medium text-accent" />
      </div>
      <ProductListing basePath={routes.sale(sale.slug)} searchParams={searchParams} scope={{ sale: sale.slug }} />
    </>
  );
}

export default function SaleDetailPage(props: PageProps<"/sale/[slug]">) {
  return (
    <Suspense
      fallback={
        <>
          <div className="container-site flex flex-col gap-4 py-8 md:py-12">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-12 w-72" />
          </div>
          <ProductListingSkeleton />
        </>
      }
    >
      <SaleContent {...props} />
    </Suspense>
  );
}
