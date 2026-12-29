import { Breadcrumbs } from "@/components/ui";
import { routes } from "@/config/routes";
import { formatDate } from "@/lib/date";
import type { SitePage } from "@/types";
import { PageText } from "./page-text";

export function PageArticle({ page }: { page: SitePage }) {
  return (
    <article className="container-site max-w-3xl py-10">
      <Breadcrumbs
        items={[
          { name: "Home", href: routes.home() },
          { name: page.title, href: page.path },
        ]}
      />
      <h1 className="mt-6 font-display text-4xl md:text-5xl">{page.title}</h1>
      <p className="mb-8 mt-3 text-xs text-muted">Last updated {formatDate(page.updatedAt)}</p>
      <PageText>{page.content}</PageText>
    </article>
  );
}
