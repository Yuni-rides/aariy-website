import { Suspense } from "react";
import { ButtonLink, EmptyState, Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { CollectionHeader, ProductListing, ProductListingSkeleton, hasActiveFilters } from "@/features/catalog";
import { SaleCard } from "@/features/sale";
import { buildMetadata } from "@/lib/seo";
import { listSales } from "@/services";

export async function generateMetadata({ searchParams }: PageProps<"/sale">) {
  return buildMetadata({
    title: "Sale",
    description: "Live offers from verified Pakistani brands. Prices already include the discount.",
    path: routes.sales(),
    noIndex: hasActiveFilters(await searchParams),
  });
}

/** Sales running now (GET /store/sales), then every product in them (GET /store/products?onSale=true). */
async function SaleContent({ searchParams }: { searchParams: PageProps<"/sale">["searchParams"] }) {
  const sales = await listSales();
  if (sales.length === 0) {
    return (
      <div className="container-site">
        <EmptyState
          title="No sale running right now"
          description="Check back soon for offers from our brands."
          action={<ButtonLink href={routes.collection("new-in")}>Shop New In</ButtonLink>}
        />
      </div>
    );
  }
  return (
    <>
      <section aria-label="Running sales" className="container-site mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sales.map((sale) => (
          <SaleCard key={sale.id} sale={sale} />
        ))}
      </section>
      <ProductListing basePath={routes.sales()} searchParams={searchParams} scope={{ onSale: true }} />
    </>
  );
}

export default function SalePage({ searchParams }: PageProps<"/sale">) {
  return (
    <>
      <CollectionHeader
        title="Sale"
        description="Live offers from our brands. Prices already include the discount."
        breadcrumbs={[
          { name: "Home", href: routes.home() },
          { name: "Sale", href: routes.sales() },
        ]}
      />
      <Suspense
        fallback={
          <>
            <div className="container-site mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="aspect-[2/1] w-full rounded-card" />
            </div>
            <ProductListingSkeleton />
          </>
        }
      >
        <SaleContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
