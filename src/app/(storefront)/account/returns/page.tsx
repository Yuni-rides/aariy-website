import Link from "next/link";
import { Suspense } from "react";
import { Badge, EmptyState, Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { AccountPager } from "@/features/account";
import { titleCase } from "@/features/account/lib/order-status";
import { forBuyer } from "@/features/account/lib/require-buyer";
import { PriceText } from "@/features/locale/components/price-text";
import { formatDate } from "@/lib/date";
import { buildMetadata } from "@/lib/seo";
import { listReturns } from "@/services";

export const metadata = buildMetadata({ title: "Returns", path: routes.returns(), noIndex: true });

const TONE: Record<string, "neutral" | "accent" | "success" | "warning" | "danger"> = {
  REQUESTED: "warning",
  APPROVED: "accent",
  RECEIVED: "accent",
  REFUNDED: "success",
  COMPLETED: "success",
  REJECTED: "danger",
  CANCELLED: "danger",
};

async function Returns({ searchParams }: { searchParams: PageProps<"/account/returns">["searchParams"] }) {
  const { page: rawPage } = await searchParams;
  const page = Math.max(1, Number(rawPage) || 1);
  const returns = await forBuyer(routes.returns(), () => listReturns(page));

  if (returns.items.length === 0) {
    return (
      <EmptyState
        title="No returns"
        description="To return something, open the order and choose Request a return."
      />
    );
  }

  return (
    <>
      <ul className="divide-y divide-line rounded-card border border-line bg-surface">
        {returns.items.map((r) => (
          <li key={r.caseNumber} className="flex flex-wrap items-center gap-x-6 gap-y-2 p-5 text-sm">
            <div className="min-w-32">
              <p className="font-medium">{r.caseNumber}</p>
              {r.createdAt && <p className="text-xs text-muted">{formatDate(r.createdAt)}</p>}
            </div>
            <Badge tone={TONE[r.status.toUpperCase()] ?? "neutral"}>{titleCase(r.status)}</Badge>
            <p className="flex-1 text-muted">
              {r.items.map((i) => `${i.name}${i.quantity > 1 ? ` × ${i.quantity}` : ""}`).join(", ")}
              {r.reason && ` · ${titleCase(r.reason)}`}
            </p>
            {r.refund && (
              <p>
                Refund <PriceText value={r.refund} />
              </p>
            )}
            {r.orderNumber && (
              <Link href={routes.order(r.orderNumber)} className="text-xs underline underline-offset-4">
                Order {r.orderNumber}
              </Link>
            )}
          </li>
        ))}
      </ul>
      <AccountPager page={returns.page} totalPages={returns.totalPages} href={(p) => (p > 1 ? `${routes.returns()}?page=${p}` : routes.returns())} />
    </>
  );
}

export default function ReturnsPage({ searchParams }: PageProps<"/account/returns">) {
  return (
    <>
      <h1 className="mb-6 font-display text-4xl">Returns</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Returns searchParams={searchParams} />
      </Suspense>
    </>
  );
}
