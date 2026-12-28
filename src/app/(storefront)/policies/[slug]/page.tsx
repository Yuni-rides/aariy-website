import { notFound } from "next/navigation";
import { PageArticle } from "@/features/pages";
import { buildMetadata } from "@/lib/seo";
import { getSitePage } from "@/services";

/** The built-in policies; their text is edited in the admin panel. */
const POLICIES = ["terms", "privacy", "returns", "shipping", "prohibited-products"];

export function generateStaticParams() {
  return POLICIES.map((slug) => ({ slug }));
}

const getPolicy = async (slug: string) => (POLICIES.includes(slug) ? getSitePage(slug) : null);

export async function generateMetadata({ params }: PageProps<"/policies/[slug]">) {
  const page = await getPolicy((await params).slug);
  if (!page) return {};
  return buildMetadata({
    title: page.metaTitle || page.title,
    description: page.metaDescription || undefined,
    path: page.path,
    type: "article",
  });
}

export default async function PolicyPage({ params }: PageProps<"/policies/[slug]">) {
  const page = await getPolicy((await params).slug);
  if (!page) notFound();
  return <PageArticle page={page} />;
}
