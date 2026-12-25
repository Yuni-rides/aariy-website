"use server";

import { z } from "zod";
import { apiErrorMessage } from "@/lib/api";
import { getSessionToken } from "@/lib/session";
import { addToWishlist, getWishlist, removeFromWishlist } from "@/services";

/**
 * Signed-in buyers' wishlist lives on the API; guests keep theirs in localStorage
 * (sent along at sign-in and synced). These tell the browser which one applies.
 */
export type WishlistIdsResult = { signedIn: false } | { signedIn: true; productIds: string[] } | { signedIn: true; error: string };

const productId = z.string().min(1).max(100);

export async function loadWishlistIdsAction(): Promise<WishlistIdsResult> {
  if (!(await getSessionToken())) return { signedIn: false };
  try {
    // productIds lists every saved product, not just this page.
    return { signedIn: true, productIds: (await getWishlist(1)).productIds };
  } catch (error) {
    return { signedIn: true, error: apiErrorMessage(error, "We couldn't load your wishlist.") };
  }
}

export async function toggleWishlistAction(id: string, save: boolean): Promise<WishlistIdsResult> {
  if (!(await getSessionToken())) return { signedIn: false };
  const parsed = productId.safeParse(id);
  if (!parsed.success) return { signedIn: true, error: "This product can't be saved." };
  try {
    const productIds = save ? await addToWishlist(parsed.data) : await removeFromWishlist(parsed.data);
    return { signedIn: true, productIds };
  } catch (error) {
    return { signedIn: true, error: apiErrorMessage(error, "We couldn't update your wishlist.") };
  }
}
