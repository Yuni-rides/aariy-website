import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button, ButtonLink, Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { OrderList } from "@/features/account";
import { forBuyer } from "@/features/account/lib/require-buyer";
import { signOutAction } from "@/features/auth";
import { getCurrentCustomer, listOrders } from "@/services";

async function AccountOverview() {
  const customer = await getCurrentCustomer();
  if (!customer) redirect(routes.login(routes.account()));
  const orders = await forBuyer(routes.account(), () => listOrders(1));

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">Hello, {customer.name.split(" ")[0]}</h1>
          <p className="mt-1 text-sm text-muted">{customer.email}</p>
        </div>
        <form action={signOutAction}>
          <Button type="submit" variant="link">
            Sign out
          </Button>
        </form>
      </header>
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-medium">Recent orders</h2>
          {orders.total > 3 && (
            <ButtonLink href={routes.orders()} variant="link">
              All orders
            </ButtonLink>
          )}
        </div>
        <OrderList orders={orders.items.slice(0, 3)} />
      </section>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <AccountOverview />
    </Suspense>
  );
}
