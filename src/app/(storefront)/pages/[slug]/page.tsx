import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageArticle } from "@/features/pages";
import { buildMetadata } from "@/lib/seo";
import { getSitePage } from "@/services";

/** Pages staff add in the admin panel. Built-in ones have their own address, so they are not shown here too. */
const getAddedPage = async (slug: string) => {
  const page = await getSitePage(slug);
  return page?.path === `/pages/${slug}` ? page : null;
};

export async function generateMetadata({ params }: PageProps<"/pages/[slug]">) {
  const page = await getAddedPage((await params).slug);
  if (!page) return {};
  return buildMetadata({
    title: page.metaTitle || page.title,
    description: page.metaDescription || undefined,
    path: page.path,
    type: "article",
  });
}

async function AddedPage({ params }: Pick<PageProps<"/pages/[slug]">, "params">) {
  const page = await getAddedPage((await params).slug);
  if (!page) notFound();
  return <PageArticle page={page} />;
}

export default function AddedPageRoute({ params }: PageProps<"/pages/[slug]">) {
  return (
    <Suspense fallback={<div className="container-site min-h-[60vh] max-w-3xl py-10" />}>
      <AddedPage params={params} />
    </Suspense>
  );
}
