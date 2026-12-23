import type { ReactNode } from "react";
import { ProductGrid, ProductGridSkeleton } from "@/components/product";
import { ButtonLink, EmptyState, Skeleton } from "@/components/ui";
import { getProductFacets, listBrandCollections, listProducts } from "@/services";
import type { ProductFilters } from "@/types";
import { parseFilters, type SearchParams } from "../lib/filters";
import { ActiveFilters } from "./active-filters";
import { FilterBar } from "./filter-bar";
import { Pagination } from "./pagination";

type ProductListingProps = {
  basePath: string;
  searchParams: Promise<SearchParams>;
  /** Fixed scope of the listing, e.g. a collection, category, brand or sale. URL filters are applied on top. */
  scope: Pick<ProductFilters, "collection" | "brand" | "category" | "sale" | "onSale">;
  /** The collection comes from tabs above the listing, so it isn't shown as a removable filter. */
  lockCollection?: boolean;
  /** Shown instead of the default "No products found" when nothing matches. */
  empty?: ReactNode;
};

/**
 * Shared listing used by collection, brand, sale and search pages.
 * Reads searchParams, so the page renders it inside <Suspense>;
 * the header and layout above stay in the static shell.
 */
export async function ProductListing({ basePath, searchParams, scope, lockCollection, empty }: ProductListingProps) {
  const params = await searchParams;
  const picked = parseFilters(params);
  const filters = { ...picked, ...scope };
  // On a category page the Category filter narrows to one of its sub categories.
  if (scope.category && picked.category?.startsWith(`${scope.category}/`)) filters.category = picked.category;
  // The options cover the whole listing, so picking one doesn't remove the others.
  const [result, facets, collections] = await Promise.all([
    listProducts(filters),
    getProductFacets({ collection: filters.collection, q: filters.q, ...scope }),
    // On the brand page only; its Collections page has tabs for this.
    scope.brand && !scope.collection ? listBrandCollections(scope.brand) : [],
  ]);

  return (
    <div className="container-site">
      <FilterBar
        facets={{
          ...facets,
          // A single sale's page has nothing more to pick.
          sales: scope.sale ? [] : facets.sales,
          collections: collections.map(({ collection, productCount }) => ({
            value: collection.slug,
            label: collection.title,
            count: productCount,
          })),
        }}
        params={params}
        total={result.total}
      />
      <div>
        <ActiveFilters basePath={basePath} params={params} lockCollection={lockCollection} />
        {result.items.length === 0 ? (
          (empty ?? <EmptyState
            title="No products found"
            description="Try removing a filter or searching for something else."
            action={<ButtonLink href={basePath} variant="secondary">Clear filters</ButtonLink>}
          />)
        ) : (
          <ProductGrid products={result.items} priorityCount={4} />
        )}
        <Pagination basePath={basePath} params={params} page={result.page} totalPages={result.totalPages} />
      </div>
    </div>
  );
}

export function ProductListingSkeleton() {
  return (
    <div className="container-site">
      <div className="mb-6 flex gap-2.5 overflow-hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-28 shrink-0" />
        ))}
      </div>
      <ProductGridSkeleton />
    </div>
  );
}
