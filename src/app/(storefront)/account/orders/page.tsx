import { Suspense } from "react";
import { Button, Input, Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { AccountPager, OrderList } from "@/features/account";
import { forBuyer } from "@/features/account/lib/require-buyer";
import { listOrders } from "@/services";

async function Orders({ searchParams }: { searchParams: PageProps<"/account/orders">["searchParams"] }) {
  const { page: rawPage, search: rawSearch } = await searchParams;
  const page = Math.max(1, Number(rawPage) || 1);
  const search = typeof rawSearch === "string" ? rawSearch.trim().slice(0, 60) : "";
  const orders = await forBuyer(routes.orders(), () => listOrders(page, search || undefined));
  const href = (p: number) => `${routes.orders(p)}${search ? `${p > 1 ? "&" : "?"}search=${encodeURIComponent(search)}` : ""}`;

  return (
    <>
      <form role="search" className="mb-6 flex gap-2">
        <label htmlFor="search" className="sr-only">
          Search orders
        </label>
        <Input id="search" name="search" defaultValue={search} placeholder="Order number" className="max-w-xs" />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>
      <OrderList orders={orders.items} searched={Boolean(search)} />
      <AccountPager page={orders.page} totalPages={orders.totalPages} href={href} />
    </>
  );
}

export default function OrdersPage({ searchParams }: PageProps<"/account/orders">) {
  return (
    <>
      <h1 className="mb-6 font-display text-4xl">Orders</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </>
  );
}
