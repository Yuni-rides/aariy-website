import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink, Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { ConfirmCodButton } from "@/features/checkout/components/confirm-cod";
import { PriceText } from "@/features/locale/components/price-text";
import { isNotFound, isUnauthorized } from "@/lib/api";
import { buildMetadata } from "@/lib/seo";
import { getOrder } from "@/services";

export const metadata = buildMetadata({ title: "Confirm your order", path: "/checkout/confirm", noIndex: true });

async function Confirm({ searchParams }: { searchParams: PageProps<"/checkout/confirm">["searchParams"] }) {
  const { order: orderNumber } = await searchParams;
  if (typeof orderNumber !== "string") notFound();
  const order = await getOrder(orderNumber).catch((error) => {
    if (isUnauthorized(error)) redirect(routes.login(routes.checkoutConfirm(orderNumber)));
    if (isNotFound(error)) notFound();
    throw error;
  });
  if (order.status !== "AWAITING_COD_CONFIRMATION") redirect(routes.checkoutResult(order.orderNumber));

  const items = order.subOrders.flatMap((so) => so.items);
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6 py-12">
      <div className="text-center">
        <h1 className="font-display text-4xl">Confirm your order</h1>
        <p className="mt-2 text-sm text-muted">
          Order <strong className="font-medium text-ink">{order.orderNumber}</strong> is waiting for your confirmation. It
          expires if it isn&apos;t confirmed.
        </p>
      </div>
      <section className="rounded-card border border-line bg-surface p-5 text-sm">
        <ul className="flex flex-col gap-2">
          {items.map((i) => (
            <li key={i.orderLineId} className="flex justify-between gap-4">
              <span>
                {i.name}
                <span className="text-muted"> × {i.quantity}</span>
              </span>
              <PriceText value={{ ...i.unitPrice, amount: i.unitPrice.amount * i.quantity }} />
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-between border-t border-line pt-3 font-medium">
          <span>Total to pay on delivery</span>
          <PriceText value={order.total} />
        </div>
        {order.delivery.city && (
          <p className="mt-3 text-xs text-muted">
            Delivering to {order.delivery.name}, {order.delivery.city}
          </p>
        )}
      </section>
      <ConfirmCodButton orderNumber={order.orderNumber} />
      <ButtonLink href={routes.trackOrder(order.orderNumber)} variant="link" className="self-center">
        View order
      </ButtonLink>
    </div>
  );
}

export default function ConfirmPage({ searchParams }: PageProps<"/checkout/confirm">) {
  return (
    <div className="container-site">
      <Suspense fallback={<Skeleton className="mx-auto my-12 h-96 max-w-lg rounded-card" />}>
        <Confirm searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
