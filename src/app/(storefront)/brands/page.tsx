import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { seoPages } from "@/config/seo-pages";
import { BrandDirectory } from "@/features/brands";
import { CollectionHeader, Pagination, type SearchParams } from "@/features/catalog";
import { routes } from "@/config/routes";
import { buildMetadata } from "@/lib/seo";
import { toNumber } from "@/lib/utils";
import { listBrandPage } from "@/services";

export const metadata = buildMetadata(seoPages.brands);

/** One page of brands (?page=n, 24 a page) with numbered pagination below. */
async function BrandList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const requested = toNumber(params.page);
  const page = requested && requested >= 1 ? Math.floor(requested) : 1;
  const result = await listBrandPage(page);
  if (page > result.totalPages) notFound();

  return (
    <>
      <BrandDirectory brands={result.items} />
      <Pagination basePath={routes.brands()} params={params} page={result.page} totalPages={result.totalPages} />
    </>
  );
}

function BrandListSkeleton() {
  return (
    <div className="container-site grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-64 w-full rounded-card" />
      ))}
    </div>
  );
}

export default function BrandsPage({ searchParams }: PageProps<"/brands">) {
  return (
    <div className="pb-8">
      <CollectionHeader
        title="All brands"
        description="Every brand on Aariy is verified before it can sell. Discover their stories and latest collections."
        breadcrumbs={[
          { name: "Home", href: routes.home() },
          { name: "Brands", href: routes.brands() },
        ]}
      />
      <Suspense fallback={<BrandListSkeleton />}>
        <BrandList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
