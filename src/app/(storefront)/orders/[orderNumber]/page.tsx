import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { OrderDetail } from "@/features/account";
import { isNotFound, isUnauthorized } from "@/lib/api";
import { buildMetadata } from "@/lib/seo";
import { getSessionToken } from "@/lib/session";
import { getOrder } from "@/services";

export const metadata = buildMetadata({ title: "Your order", path: "/orders", noIndex: true });

/**
 * The link in the order email. Guests: /orders/<orderNumber>?token=<orderToken> (sent as X-Order-Token).
 * Without a token: the guest token saved at checkout, else the signed-in buyer; else sign in.
 */
async function OrderContent({ params, searchParams }: PageProps<"/orders/[orderNumber]">) {
  const [{ orderNumber }, { token }] = await Promise.all([params, searchParams]);
  const orderToken = typeof token === "string" && token.length <= 200 ? token : undefined;
  const signedIn = Boolean(await getSessionToken());
  const order = await getOrder(orderNumber, orderToken).catch((error) => {
    if (isUnauthorized(error)) redirect(routes.login(routes.trackOrder(orderNumber)));
    // A wrong or old token, or someone else's order.
    if (isNotFound(error)) notFound();
    throw error;
  });

  return (
    <>
      {signedIn && (
        <Link href={routes.orders()} className="mb-3 inline-block text-sm text-muted hover:text-ink">
          ← All orders
        </Link>
      )}
      <OrderDetail order={order} publicPage orderToken={orderToken} signedIn={signedIn} />
      {!signedIn && (
        <p className="mt-8 text-sm text-muted">
          <Link href={routes.login(routes.orders())} className="font-medium text-ink underline underline-offset-4">
            Sign in
          </Link>{" "}
          with the email you ordered with to see all your orders and request returns.
        </p>
      )}
    </>
  );
}

export default function OrderPage(props: PageProps<"/orders/[orderNumber]">) {
  return (
    <div className="container-site py-10">
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
        <OrderContent {...props} />
      </Suspense>
    </div>
  );
}
