import type { MetadataRoute } from "next";
import { routes } from "@/config/routes";
import { flattenCategories } from "@/lib/categories";
import { absoluteUrl } from "@/lib/seo";
import {
  getCategoryTree,
  getProductSlugsForBuild,
  listBrands,
  listCollections,
  listSitePages,
} from "@/services";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [collections, categories, brands, productSlugs, pages] = await Promise.all([
    listCollections(),
    getCategoryTree(),
    listBrands(),
    getProductSlugsForBuild(),
    listSitePages(),
  ]);

  return [
    { url: absoluteUrl(routes.home()), changeFrequency: "daily", priority: 1 },
    {
      url: absoluteUrl(routes.brands()),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    { url: absoluteUrl(routes.about()), changeFrequency: "monthly", priority: 0.5 },
    ...collections
      .filter((c) => c.indexable)
      .map((c) => ({
        url: absoluteUrl(routes.collection(c.slug)),
        changeFrequency: "daily" as const,
        priority: 0.8,
      })),
    ...flattenCategories(categories).map((e) => ({
      url: absoluteUrl(e.href),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...brands.map((b) => ({
      url: absoluteUrl(routes.brand(b.slug)),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...productSlugs.map((slug) => ({
      url: absoluteUrl(routes.product(slug)),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    // About is always listed above, also while its page is a draft.
    ...pages
      .filter((p) => p.path !== routes.about())
      .map((p) => ({
        url: absoluteUrl(p.path),
        lastModified: p.updatedAt,
        changeFrequency: "yearly" as const,
        priority: 0.2,
      })),
  ];
}
