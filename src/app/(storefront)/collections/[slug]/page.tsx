import { notFound, permanentRedirect, redirect } from "next/navigation";
import { Suspense } from "react";
import { routes } from "@/config/routes";
import {
  CollectionHeader,
  CollectionTabs,
  ProductListing,
  ProductListingSkeleton,
  hasActiveFilters,
} from "@/features/catalog";
import { buildMetadata } from "@/lib/seo";
import { getCollectionBySlug, listCollectionTabs, listCollections } from "@/services";

export async function generateStaticParams() {
  const collections = await listCollections();
  return collections.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/collections/[slug]">) {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);
  if (!collection) return {};

  const filtered = hasActiveFilters(await searchParams);
  return buildMetadata({
    // The admin's SEO title already carries the site name, so it skips the "| Aariee" template.
    title: collection.metaTitle ?? collection.title,
    absoluteTitle: Boolean(collection.metaTitle),
    description: collection.metaDescription ?? collection.description,
    path: routes.collection(slug),
    noIndex: filtered || !collection.indexable,
  });
}

export default async function CollectionPage({
  params,
  searchParams,
}: PageProps<"/collections/[slug]">) {
  const { slug } = await params;
  // Old menu link: sales have their own page now.
  if (slug === "sale") permanentRedirect(routes.sales());
  const [collection, tabs] = await Promise.all([getCollectionBySlug(slug), listCollectionTabs()]);
  // Old "New In" link: the API has no such collection.
  if (!collection && slug === "new-in") redirect(routes.newIn());
  if (!collection) notFound();

  return (
    <>
      <CollectionHeader
        title={collection.title}
        description={collection.description}
        breadcrumbs={[
          { name: "Home", href: routes.home() },
          { name: collection.title, href: routes.collection(slug) },
        ]}
      />
      {tabs.some((t) => t.slug === slug) && <CollectionTabs collections={tabs} active={slug} />}
      <Suspense fallback={<ProductListingSkeleton />}>
        <ProductListing
          basePath={routes.collection(slug)}
          searchParams={searchParams}
          scope={{ collection: slug }}
        />
      </Suspense>
    </>
  );
}
