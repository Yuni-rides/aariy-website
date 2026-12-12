import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { seoPages } from "@/config/seo-pages";
import { ProductListing, ProductListingSkeleton } from "@/features/catalog";
import { SearchEmpty, SearchHeader } from "@/features/search";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({ ...seoPages.search, noIndex: true });

/**
 * /search?q=: GET /store/products?search= with the usual filters. Without a sort the API ranks
 * by match ("Best match"). The text stays in the URL, so a refresh or a shared link shows the same results.
 */
async function Results({ searchParams }: PageProps<"/search">) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  // Nothing typed yet: only the search box.
  if (!query) return null;
  return (
    <ProductListing basePath={routes.search()} searchParams={searchParams} scope={{}} empty={<SearchEmpty query={query} />} />
  );
}

export default function SearchPage(props: PageProps<"/search">) {
  return (
    <>
      <Suspense
        fallback={
          <div className="container-site py-12">
            <Skeleton className="h-14 max-w-2xl rounded-full" />
          </div>
        }
      >
        <SearchHeader searchParams={props.searchParams} />
      </Suspense>
      <Suspense fallback={<ProductListingSkeleton />}>
        <Results {...props} />
      </Suspense>
    </>
  );
}
