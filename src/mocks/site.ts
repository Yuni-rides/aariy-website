import { siteConfig } from "@/config/site";
import type { SiteInfo, SitePage } from "@/types";
import { policies, type Policy } from "./policies";

const toMarkdown = (p: Policy) =>
  [
    p.intro,
    ...p.sections.flatMap((s) => [`## ${s.heading}`, ...s.body, s.list?.map((item) => `- ${item}`).join("\n")]),
  ]
    .filter(Boolean)
    .join("\n\n");

export const sitePages: SitePage[] = policies.map((p) => ({
  slug: p.slug,
  title: p.title,
  path: `/policies/${p.slug}`,
  content: toMarkdown(p),
  metaTitle: "",
  metaDescription: p.description,
  updatedAt: p.updatedAt,
}));

/** Also shown when the API cannot be reached, so every page keeps a footer. */
export const siteInfo: SiteInfo = {
  tagline: siteConfig.tagline,
  contact: { email: siteConfig.contact.email, phone: null, address: null },
  social: siteConfig.social,
  footer: {
    text: null,
    copyright: `${siteConfig.legalName}. All rights reserved.`,
    groups: [
      {
        title: "Shop",
        links: [
          { label: "New In", url: "/collections/all" },
          { label: "Ready to Wear", url: "/collections/everyday-pret-ready-to-wear" },
          { label: "All Brands", url: "/brands" },
          { label: "Sale", url: "/sale" },
        ],
      },
      {
        title: "Company",
        links: [
          { label: "About Us", url: "/about" },
          { label: "Become a Seller", url: "/become-a-seller" },
        ],
      },
      {
        title: "Help",
        links: [
          { label: "Contact Us", url: "/contact" },
          { label: "Track Order", url: "/account/orders" },
          { label: "Shipping", url: "/policies/shipping" },
          { label: "Returns", url: "/policies/returns" },
        ],
      },
      {
        title: "Legal",
        links: [
          { label: "Terms of Service", url: "/policies/terms" },
          { label: "Privacy Policy", url: "/policies/privacy" },
          { label: "Prohibited Products", url: "/policies/prohibited-products" },
        ],
      },
    ],
  },
};
