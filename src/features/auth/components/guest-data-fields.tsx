"use client";

import { useCartStore } from "@/features/cart/store/cart-store";
import { useWishlistStore } from "@/features/wishlist/store/wishlist-store";
import { useHydrated } from "@/hooks/use-hydrated";

/**
 * Sent with the sign-in code: the guest basket token and the products saved as a guest,
 * so the server can merge the basket and sync the wishlist right after sign-in.
 */
export function GuestDataFields() {
  const hydrated = useHydrated();
  const cartToken = useCartStore((s) => s.cartToken);
  const wishlistIds = useWishlistStore((s) => s.items.map((p) => p.id).join(","));
  if (!hydrated) return null;
  return (
    <>
      {cartToken && <input type="hidden" name="cartToken" value={cartToken} />}
      {wishlistIds && <input type="hidden" name="wishlistIds" value={wishlistIds} />}
    </>
  );
}
