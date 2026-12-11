import { Suspense } from "react";
import { ProductGrid } from "@/components/product";
import { ButtonLink, EmptyState, Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { AccountPager } from "@/features/account";
import { forBuyer } from "@/features/account/lib/require-buyer";
import { WishlistView } from "@/features/wishlist";
import { getSessionToken } from "@/lib/session";
import { buildMetadata } from "@/lib/seo";
import { getWishlist } from "@/services";

export const metadata = buildMetadata({ title: "Wishlist", path: "/wishlist", noIndex: true });

/** Signed in: the API's wishlist (GET /store/wishlist). Guest: the one in this browser. */
async function Wishlist({ searchParams }: { searchParams: PageProps<"/wishlist">["searchParams"] }) {
  if (!(await getSessionToken())) return <WishlistView />;
  const { page: rawPage } = await searchParams;
  const page = Math.max(1, Number(rawPage) || 1);
  const wishlist = await forBuyer(routes.wishlist(), () => getWishlist(page));

  if (wishlist.items.length === 0 && wishlist.unavailable.length === 0) {
    return (
      <EmptyState
        title="Your wishlist is empty"
        description="Tap the heart on any product to save it here."
        action={<ButtonLink href={routes.home()}>Start browsing</ButtonLink>}
      />
    );
  }
  return (
    <>
      <ProductGrid products={wishlist.items} />
      {wishlist.unavailable.length > 0 && (
        <p className="mt-8 text-sm text-muted">No longer available: {wishlist.unavailable.join(", ")}</p>
      )}
      <AccountPager page={wishlist.page} totalPages={wishlist.totalPages} href={(p) => (p > 1 ? `${routes.wishlist()}?page=${p}` : routes.wishlist())} />
    </>
  );
}

export default function WishlistPage({ searchParams }: PageProps<"/wishlist">) {
  return (
    <div className="container-site py-10">
      <h1 className="mb-8 text-4xl font-semibold">Wishlist</h1>
      <Suspense fallback={<Skeleton className="h-80 w-full rounded-card" />}>
        <Wishlist searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
