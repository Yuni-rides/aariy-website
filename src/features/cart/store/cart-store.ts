"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Cart, ImageAsset } from "@/types";
import {
  addToCartAction,
  loadCartAction,
  removeCartItemAction,
  updateCartItemAction,
  type CartActionResult,
} from "../actions";

/**
 * The basket lives on the API (totals, stock, delivery are the server's). The browser keeps:
 * - the guest cart token (sent as X-Cart-Token until the shopper signs in; merged at sign-in),
 * - each line's image (the cart API sends none),
 * - the piece count, so the header badge shows before the basket loads.
 */
type CartState = {
  cartToken: string | null;
  images: Record<string, ImageAsset>;
  count: number;
  cart: Cart | null;
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  /** Variant being changed, to disable its stepper. */
  busy: string | null;
  load: () => Promise<void>;
  add: (variantId: string, quantity: number, image?: ImageAsset) => Promise<{ ok: boolean; error?: string }>;
  setQuantity: (variantId: string, quantity: number) => Promise<void>;
  remove: (variantId: string) => Promise<void>;
  /** After an order is placed the server empties the basket; reload it. */
  reset: () => void;
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => {
      function apply(result: CartActionResult) {
        if (!result.ok) {
          set({ error: result.error, busy: null, status: get().cart ? "ready" : "error" });
          return;
        }
        const keep = new Set(result.cart.groups.flatMap((g) => g.lines.map((l) => l.variantId)));
        const images = Object.fromEntries(Object.entries(get().images).filter(([id]) => keep.has(id)));
        set({
          cart: result.cart,
          // Signed in: the basket follows the buyer's token and the guest token is done with.
          cartToken: result.signedIn ? null : result.cartToken,
          images,
          count: result.cart.count,
          status: "ready",
          error: null,
          busy: null,
        });
      }

      return {
        cartToken: null,
        images: {},
        count: 0,
        cart: null,
        status: "idle",
        error: null,
        busy: null,
        load: async () => {
          set({ status: get().cart ? "ready" : "loading" });
          apply(await loadCartAction(get().cartToken));
        },
        add: async (variantId, quantity, image) => {
          if (image) set({ images: { ...get().images, [variantId]: image } });
          const result = await addToCartAction(get().cartToken, variantId, quantity);
          apply(result);
          return result.ok ? { ok: true } : { ok: false, error: result.error };
        },
        setQuantity: async (variantId, quantity) => {
          set({ busy: variantId, error: null });
          apply(await updateCartItemAction(get().cartToken, variantId, quantity));
        },
        remove: async (variantId) => {
          set({ busy: variantId, error: null });
          apply(await removeCartItemAction(get().cartToken, variantId));
        },
        reset: () => set({ cart: null, count: 0, status: "idle" }),
      };
    },
    {
      name: "aariy-cart",
      // v1 kept the whole basket in the browser; the API owns it now.
      version: 2,
      migrate: () => ({ cartToken: null, images: {}, count: 0 }),
      partialize: (s) => ({ cartToken: s.cartToken, images: s.images, count: s.count }),
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

/** Load the basket once per visit (header badge, basket and checkout pages share it). */
let loading: Promise<void> | null = null;
export function ensureCartLoaded(): Promise<void> {
  loading ??= useCartStore.getState().load();
  return loading;
}

/** Load it again, e.g. after sign-in merged the guest basket into the buyer's. */
export function refreshCart(): Promise<void> {
  loading = null;
  return ensureCartLoaded();
}

export { useHydrated } from "@/hooks/use-hydrated";
