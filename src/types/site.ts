/** A page written in the admin panel (Settings › Pages). */
export type SitePage = {
  slug: string;
  title: string;
  /** Where it is on this website, e.g. /policies/privacy or /pages/size-guide. */
  path: string;
  /** Markdown. */
  content: string;
  metaTitle: string;
  metaDescription: string;
  updatedAt: string;
};

export type SitePageLink = Pick<SitePage, "slug" | "title" | "path" | "updatedAt">;

/** Footer and contact details (admin: Settings › Store info and Footer). */
export type SiteInfo = {
  tagline: string | null;
  contact: { email: string | null; phone: string | null; address: string | null };
  social: Record<string, string>;
  footer: {
    text: string | null;
    copyright: string | null;
    groups: { title: string; links: { label: string; url: string }[] }[];
  };
};
