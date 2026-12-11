import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink, Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { OrderConfirmation } from "@/features/checkout";
import { isNotFound, isUnauthorized } from "@/lib/api";
import { buildMetadata } from "@/lib/seo";
import { getOrder } from "@/services";

export const metadata = buildMetadata({ title: "Payment", path: "/checkout/result", noIndex: true });

/** The card gateway sends the buyer here: ?order=<orderNumber>, plus &cancelled=1 if they cancelled. */
async function Result({ searchParams }: { searchParams: PageProps<"/checkout/result">["searchParams"] }) {
  const { order: orderNumber, cancelled } = await searchParams;
  if (typeof orderNumber !== "string") notFound();
  const order = await getOrder(orderNumber).catch((error) => {
    if (isUnauthorized(error)) redirect(routes.login(routes.checkoutResult(orderNumber)));
    if (isNotFound(error)) notFound();
    throw error;
  });

  if (order.status === "AWAITING_COD_CONFIRMATION") redirect(routes.checkoutConfirm(order.orderNumber));
  if (["CONFIRMED", "PARTIALLY_FULFILLED", "COMPLETED"].includes(order.status)) {
    return <OrderConfirmation orderNumber={order.orderNumber} />;
  }

  const message =
    order.status === "PENDING_PAYMENT"
      ? cancelled
        ? "You cancelled the payment. The order is kept for 15 minutes, then it expires."
        : "We're waiting for the payment to come through. Refresh this page in a moment."
      : order.status === "EXPIRED"
        ? "The payment wasn't completed in time, so this order expired. Your basket items can be ordered again."
        : "This order was cancelled.";

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-5 py-16 text-center">
      <h1 className="font-display text-4xl">{order.status === "PENDING_PAYMENT" ? "Payment not received" : "Order not placed"}</h1>
      <p className="text-sm">
        Order number <strong className="font-medium">{order.orderNumber}</strong>
      </p>
      <p className="text-sm text-muted">{message}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <ButtonLink href={routes.trackOrder(order.orderNumber)}>View order</ButtonLink>
        <ButtonLink href={routes.cart()} variant="secondary">
          Back to basket
        </ButtonLink>
      </div>
    </div>
  );
}

export default function ResultPage({ searchParams }: PageProps<"/checkout/result">) {
  return (
    <div className="container-site">
      <Suspense fallback={<Skeleton className="mx-auto my-16 h-72 max-w-lg rounded-card" />}>
        <Result searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
