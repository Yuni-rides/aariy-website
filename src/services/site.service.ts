import { cacheLife, cacheTag } from "next/cache";
import { useMockSite } from "@/config/env";
import { apiClient, cacheTags, endpoints, isNotFound } from "@/lib/api";
import { siteInfo, sitePages } from "@/mocks/site";
import type { SiteInfo, SitePage, SitePageLink } from "@/types";
import type { ApiList, Envelope } from "./storefront-api";

/**
 * What staff edit in the admin panel (Settings › Store info, Footer and Pages).
 * Kept for about a minute, so a change shows without a redeploy.
 */

export async function getSiteInfo(): Promise<SiteInfo> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.site);
  if (useMockSite) return siteInfo;
  try {
    return (await apiClient.get<Envelope<SiteInfo>>(endpoints.siteSettings)).data;
  } catch (error) {
    // It is in the footer of every page: an API problem must not take the whole website down.
    console.error("Could not load the website info", error);
    return siteInfo;
  }
}

/** null when there is no such page, or it is not published. */
export async function getSitePage(slug: string): Promise<SitePage | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.site);
  if (useMockSite) return sitePages.find((p) => p.slug === slug) ?? null;
  try {
    return (await apiClient.get<Envelope<SitePage>>(endpoints.sitePage(slug))).data;
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

/** Every published page, for the sitemap. */
export async function listSitePages(): Promise<SitePageLink[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.site);
  if (useMockSite) return sitePages;
  const all: SitePageLink[] = [];
  for (let page = 1; ; page += 1) {
    const { data, meta } = (
      await apiClient.get<Envelope<ApiList<SitePageLink>>>(endpoints.sitePages, { query: { page, limit: 100 } })
    ).data;
    all.push(...data);
    if (!data.length || all.length >= meta.total) return all;
  }
}
