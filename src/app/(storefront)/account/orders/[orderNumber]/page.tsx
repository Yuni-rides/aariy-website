import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { OrderDetail } from "@/features/account";
import { forBuyerOrNull } from "@/features/account/lib/require-buyer";
import { getOrder } from "@/services";

async function OrderContent({ params }: { params: PageProps<"/account/orders/[orderNumber]">["params"] }) {
  const { orderNumber } = await params;
  const order = await forBuyerOrNull(routes.order(orderNumber), () => getOrder(orderNumber));
  if (!order) notFound();
  return (
    <>
      <Link href={routes.orders()} className="mb-3 inline-block text-sm text-muted hover:text-ink">
        ← All orders
      </Link>
      <OrderDetail order={order} />
    </>
  );
}

export default function OrderPage({ params }: PageProps<"/account/orders/[orderNumber]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <OrderContent params={params} />
    </Suspense>
  );
}
