"use client";

import { ProductGrid } from "@/components/product";
import { ButtonLink, EmptyState, Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { useHydrated } from "@/hooks/use-hydrated";
import { useWishlistStore } from "../store/wishlist-store";

/** A guest's wishlist (this browser only). Signed-in buyers see the API's list instead. */
export function WishlistView() {
  const items = useWishlistStore((s) => s.items);
  if (!useHydrated()) return <Skeleton className="h-80 w-full rounded-card" />;
  if (items.length === 0) {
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
      <p className="mb-6 text-sm text-muted">
        Saved on this device.{" "}
        <a href={routes.login(routes.wishlist())} className="underline underline-offset-4">
          Sign in
        </a>{" "}
        to keep your wishlist on every device.
      </p>
      <ProductGrid products={items} />
    </>
  );
}
