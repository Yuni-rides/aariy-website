"use server";

import { z } from "zod";
import { apiErrorMessage } from "@/lib/api";
import { addCartItem, getCart, removeCartItem, setCartItemQuantity, type CartResult } from "@/services";

/**
 * The basket on the API. Server actions, because a signed-in buyer's token lives in an
 * httpOnly cookie; a guest's cart token comes from the browser (localStorage) with each call.
 */
export type CartActionResult = ({ ok: true } & CartResult) | { ok: false; error: string };

const token = z.string().max(500).nullable();
const variant = z.string().min(1).max(100);
/** The API allows at most 10 of one item. */
const quantity = z.number().int().min(0).max(10);

async function run(work: () => Promise<CartResult>, fallback: string): Promise<CartActionResult> {
  try {
    return { ok: true, ...(await work()) };
  } catch (error) {
    // 409 carries the reason the shopper should see ("Only 3 left in stock").
    return { ok: false, error: apiErrorMessage(error, fallback) };
  }
}

export async function loadCartAction(cartToken: string | null): Promise<CartActionResult> {
  const t = token.safeParse(cartToken);
  return run(() => getCart(t.success ? t.data : null), "We couldn't load your basket.");
}

export async function addToCartAction(cartToken: string | null, variantId: string, qty: number): Promise<CartActionResult> {
  const input = z.object({ t: token, v: variant, q: quantity.min(1) }).safeParse({ t: cartToken, v: variantId, q: qty });
  if (!input.success) return { ok: false, error: "Please choose a size and quantity." };
  return run(() => addCartItem(input.data.t, input.data.v, input.data.q), "We couldn't add this to your basket.");
}

export async function updateCartItemAction(cartToken: string | null, variantId: string, qty: number): Promise<CartActionResult> {
  const input = z.object({ t: token, v: variant, q: quantity }).safeParse({ t: cartToken, v: variantId, q: qty });
  if (!input.success) return { ok: false, error: "You can order up to 10 of one item." };
  return run(() => setCartItemQuantity(input.data.t, input.data.v, input.data.q), "We couldn't update your basket.");
}

export async function removeCartItemAction(cartToken: string | null, variantId: string): Promise<CartActionResult> {
  const input = z.object({ t: token, v: variant }).safeParse({ t: cartToken, v: variantId });
  if (!input.success) return { ok: false, error: "We couldn't update your basket." };
  return run(() => removeCartItem(input.data.t, input.data.v), "We couldn't update your basket.");
}
