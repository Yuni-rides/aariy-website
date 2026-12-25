"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { BrandSummary, ProductSummary } from "@/types";
import { loadWishlistIdsAction, toggleWishlistAction } from "../actions";

/**
 * Saved products (heart icon).
 * - Guests: kept in localStorage; sent with the sign-in code and synced to the API.
 * - Signed in: the API's list (POST / DELETE /store/wishlist); only the saved ids are kept here.
 */
type WishlistState = {
  items: ProductSummary[];
  /** null until we know whether the shopper is signed in. */
  signedIn: boolean | null;
  serverIds: string[];
  isSaved: (productId: string) => boolean;
  toggle: (product: ProductSummary) => Promise<void>;
  remove: (productId: string) => void;
  /** Saved stores (heart on trending store cards); browser only, no API yet. */
  brands: BrandSummary[];
  toggleBrand: (brand: BrandSummary) => void;
};

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      signedIn: null,
      serverIds: [],
      isSaved: (id) => (get().signedIn ? get().serverIds.includes(id) : get().items.some((p) => p.id === id)),
      toggle: async (product) => {
        const save = !get().isSaved(product.id);
        if (get().signedIn) {
          // Show the change at once; the API's list replaces it.
          const before = get().serverIds;
          set({ serverIds: save ? [...before, product.id] : before.filter((id) => id !== product.id) });
          const result = await toggleWishlistAction(product.id, save);
          if (!result.signedIn) set({ signedIn: false, serverIds: [] });
          else if ("productIds" in result) set({ serverIds: result.productIds });
          else set({ serverIds: before });
          if (result.signedIn) return;
        }
        set((state) =>
          save ? { items: [product, ...state.items.filter((p) => p.id !== product.id)] } : { items: state.items.filter((p) => p.id !== product.id) },
        );
      },
      remove: (productId) => set((state) => ({ items: state.items.filter((p) => p.id !== productId) })),
      brands: [],
      toggleBrand: (brand) =>
        set((state) =>
          state.brands.some((b) => b.id === brand.id)
            ? { brands: state.brands.filter((b) => b.id !== brand.id) }
            : { brands: [brand, ...state.brands] },
        ),
    }),
    {
      name: "aariy-wishlist",
      version: 1,
      partialize: (s) => ({ items: s.items, brands: s.brands }),
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

/** Once per visit: are we signed in, and which products are saved on the API. */
let loading: Promise<void> | null = null;
export function ensureWishlistLoaded(): Promise<void> {
  loading ??= loadWishlistIdsAction().then((result) => {
    if (!result.signedIn) {
      useWishlistStore.setState({ signedIn: false, serverIds: [] });
      return;
    }
    // The guest list was synced at sign-in; the API's list is the one now.
    useWishlistStore.setState({ signedIn: true, serverIds: "productIds" in result ? result.productIds : [], items: [] });
  });
  return loading;
}

/**
 * Sign-in and sign-out don't reload the page, so the header tells us when the session changed:
 * then the list is loaded again (the buyer's saved products, or an empty guest list).
 */
export function syncWishlistSession(signedIn: boolean) {
  const known = useWishlistStore.getState().signedIn;
  if (known === null || known === signedIn) return;
  if (!signedIn) useWishlistStore.setState({ signedIn: false, serverIds: [] });
  loading = null;
  ensureWishlistLoaded();
}
