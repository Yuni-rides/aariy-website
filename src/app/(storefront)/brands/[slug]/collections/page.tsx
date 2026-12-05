import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { BrandCollectionTabs, BrandHero, NoBrandCollections } from "@/features/brands";
import { ProductListing, ProductListingSkeleton, hasActiveFilters, type SearchParams } from "@/features/catalog";
import { buildMetadata } from "@/lib/seo";
import { getBrandBySlug, listBrandCollections, listBrands } from "@/services";

export async function generateStaticParams() {
  const brands = await listBrands();
  return brands.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params, searchParams }: PageProps<"/brands/[slug]/collections">) {
  const { slug } = await params;
  const brand = await getBrandBySlug(slug);
  if (!brand) return {};
  return buildMetadata({
    title: `${brand.name} collections`,
    description: `Browse every ${brand.name} collection on Aariy. Verified brand, cash on delivery.`,
    path: routes.brandCollections(slug),
    image: brand.banner?.url,
    noIndex: hasActiveFilters(await searchParams),
  });
}

/** Tabs for the brand's collections, then the products of the selected one (the first by default). */
async function CollectionsBrowser({ slug, searchParams }: { slug: string; searchParams: Promise<SearchParams> }) {
  const [collections, params] = await Promise.all([listBrandCollections(slug), searchParams]);
  if (collections.length === 0) return <NoBrandCollections />;

  const requested = typeof params.collection === "string" ? params.collection : undefined;
  const active = collections.find((c) => c.collection.slug === requested)?.collection.slug ?? collections[0].collection.slug;

  return (
    <>
      <BrandCollectionTabs brandSlug={slug} collections={collections} active={active} />
      <ProductListing
        basePath={routes.brandCollections(slug)}
        searchParams={searchParams}
        scope={{ brand: slug, collection: active }}
        lockCollection
      />
    </>
  );
}

function CollectionsBrowserSkeleton() {
  return (
    <>
      <div className="container-site mb-8 flex gap-2">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-28 rounded-full" />
        ))}
      </div>
      <ProductListingSkeleton />
    </>
  );
}

export default async function BrandCollectionsPage({ params, searchParams }: PageProps<"/brands/[slug]/collections">) {
  const { slug } = await params;
  const brand = await getBrandBySlug(slug);
  if (!brand) notFound();

  return (
    <div className="pb-8">
      <BrandHero brand={brand} active="collections" />
      <Suspense fallback={<CollectionsBrowserSkeleton />}>
        <CollectionsBrowser slug={slug} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
