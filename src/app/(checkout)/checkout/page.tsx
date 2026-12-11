import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { seoPages } from "@/config/seo-pages";
import { CheckoutForm } from "@/features/checkout";
import { buildMetadata } from "@/lib/seo";
import { getCurrentCustomer, listAddresses, listProvinces } from "@/services";

export const metadata = buildMetadata({ ...seoPages.checkout, noIndex: true });

/** Signed-in buyers get their saved addresses; guests choose to sign in or order with email and address. */
async function Checkout() {
  const customer = await getCurrentCustomer();
  const [addresses, provinces] = await Promise.all([
    customer ? listAddresses().catch(() => []) : [],
    listProvinces().catch(() => []),
  ]);
  return <CheckoutForm addresses={addresses} provinces={provinces} email={customer?.email ?? ""} guest={!customer} />;
}

export default function CheckoutPage() {
  return (
    <div className="container-site py-10">
      <h1 className="mb-8 font-display text-4xl">Checkout</h1>
      <Suspense fallback={<Skeleton className="h-[32rem] w-full rounded-card" />}>
        <Checkout />
      </Suspense>
    </div>
  );
}
