import { ButtonLink } from "@/components/ui";
import { routes } from "@/config/routes";
import { PriceText } from "@/features/locale/components/price-text";
import { ConfirmCodButton } from "@/features/checkout/components/confirm-cod";
import { formatDate, formatShortDate } from "@/lib/date";
import type { DateRange, Order } from "@/types";
import { CANCELLABLE, canReturn } from "../lib/order-status";
import { CancelOrder } from "./cancel-order";
import { OrderStatusBadge } from "./order-status-badge";

const span = (r: DateRange) => (r.from === r.to ? formatShortDate(r.from) : `${formatShortDate(r.from)} – ${formatShortDate(r.to)}`);

type OrderDetailProps = {
  order: Order;
  /**
   * The public /orders/[orderNumber] page (email link): COD is confirmed right here, and cancel
   * returns to this page. Returns need a signed-in buyer, so they show only when signedIn.
   */
  publicPage?: boolean;
  orderToken?: string;
  signedIn?: boolean;
};

export function OrderDetail({ order, publicPage = false, orderToken, signedIn = true }: OrderDetailProps) {
  const returnable = signedIn && order.subOrders.some((so) => canReturn(so.returnWindowEndsAt));
  const awaitingCod = order.status === "AWAITING_COD_CONFIRMATION";
  const { delivery } = order;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl">Order {order.orderNumber}</h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-sm text-muted">
            Placed {formatDate(order.placedAt)} · {order.paymentMethod === "COD" ? "Cash on delivery" : "Paid by card"}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {awaitingCod && !publicPage && (
            <ButtonLink href={routes.checkoutConfirm(order.orderNumber)} size="sm">
              Confirm order
            </ButtonLink>
          )}
          {returnable && (
            <ButtonLink href={routes.orderReturn(order.orderNumber)} variant="secondary" size="sm">
              Request a return
            </ButtonLink>
          )}
        </div>
      </header>

      {awaitingCod && publicPage && (
        <section className="flex flex-col gap-3 rounded-card border border-accent/30 bg-accent/5 p-5 text-sm">
          <p>
            This cash-on-delivery order is waiting for your confirmation. It expires if it isn&apos;t confirmed.
          </p>
          <div className="sm:max-w-xs">
            <ConfirmCodButton orderNumber={order.orderNumber} orderToken={orderToken} />
          </div>
        </section>
      )}

      {order.subOrders.map((so) => (
        <section key={so.subOrderNumber} className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm">
              Shipped by <span className="font-medium">{so.brand}</span>
              <span className="ml-2 text-xs text-muted">{so.subOrderNumber}</span>
            </h2>
            <OrderStatusBadge status={so.status} />
          </div>
          <ul className="flex flex-col gap-3">
            {so.items.map((item) => (
              <li key={item.orderLineId} className="flex justify-between gap-4 text-sm">
                <div>
                  <p>{item.name}</p>
                  <p className="text-xs text-muted">
                    {[item.size && `Size ${item.size}`, item.color, `Qty ${item.quantity}`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <PriceText value={{ ...item.unitPrice, amount: item.unitPrice.amount * item.quantity }} />
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-1 border-t border-line pt-3 text-xs text-muted">
            {so.deliveryRange && <p>Arrives {span(so.deliveryRange)}</p>}
            {so.returnWindowEndsAt && canReturn(so.returnWindowEndsAt) && (
              <p>Returns accepted until {formatDate(so.returnWindowEndsAt)}</p>
            )}
            {so.tracking.map((t) => (
              <div key={t.trackingNumber} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  {t.courier} · {t.trackingNumber} · {t.status.toLowerCase().replaceAll("_", " ")}
                </span>
                {t.url && (
                  <a href={t.url} target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline underline-offset-4">
                    Track parcel
                  </a>
                )}
                {t.message && <span className="w-full text-warning">{t.message}</span>}
              </div>
            ))}
          </div>
          <p className="self-end text-sm">
            Subtotal <PriceText value={so.total} />
          </p>
        </section>
      ))}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-card border border-line bg-surface p-5 text-sm">
          <h2 className="mb-3 font-medium">Delivery</h2>
          <address className="not-italic leading-relaxed text-muted">
            {delivery.name}
            <br />
            {[delivery.city, delivery.region, delivery.country].filter(Boolean).join(", ")}
          </address>
        </section>
        <section className="rounded-card border border-line bg-surface p-5 text-sm">
          <h2 className="mb-3 font-medium">Payment</h2>
          <dl className="flex justify-between font-medium">
            <dt>Total</dt>
            <dd>
              <PriceText value={order.total} />
            </dd>
          </dl>
          <p className="mt-2 text-xs text-muted">Charged in PKR.</p>
        </section>
      </div>

      {CANCELLABLE.includes(order.status) && <CancelOrder orderNumber={order.orderNumber} orderToken={orderToken} publicPage={publicPage} />}
    </div>
  );
}
