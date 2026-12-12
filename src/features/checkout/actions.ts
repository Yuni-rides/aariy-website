"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { routes } from "@/config/routes";
import { apiErrorMessage, isUnauthorized } from "@/lib/api";
import { phoneFromForm } from "@/lib/phone";
import { saveOrderToken } from "@/lib/order-tokens";
import { getSessionToken } from "@/lib/session";
import { formValues, toFieldErrors } from "@/lib/validation";
import { confirmCodOrder, getAddressRules, listCities, placeOrder } from "@/services";
import type { ActionResult, City, PlacedOrder } from "@/types";
import { addressSchema, checkoutSchema } from "./lib/schema";

export type PlaceOrderState = ActionResult<PlacedOrder> | null;

/**
 * POST /store/checkout. Validates on the server, then sends the address (saved id or a new one)
 * and payment method; the API prices the basket. The Idempotency-Key comes from the form, so a
 * retried submit after a network failure can't place the order twice.
 * Guests (no session) order with their basket token, an email and a new address; the order token
 * the API returns is saved in a cookie so they can open, confirm or cancel the order.
 */
export async function placeOrderAction(_prev: PlaceOrderState, formData: FormData): Promise<PlaceOrderState> {
  const values = formValues(formData);
  const guest = !(await getSessionToken());
  const parsed = checkoutSchema.safeParse(Object.fromEntries(formData));
  const newAddress = guest || formData.get("addressId") === "new";
  const address = newAddress ? addressSchema.safeParse({ ...Object.fromEntries(formData), phone: phoneFromForm(formData) }) : null;
  const guestEmail: Record<string, string> =
    guest && parsed.success && !parsed.data.email ? { email: "Enter your email for order updates" } : {};

  if (!parsed.success || (address && !address.success) || guestEmail.email) {
    return {
      ok: false,
      error: "Please check the highlighted fields.",
      fieldErrors: {
        ...(parsed.success ? {} : toFieldErrors(parsed.error)),
        ...(address && !address.success ? toFieldErrors(address.error) : {}),
        ...guestEmail,
      },
      values,
    };
  }
  const cartToken = z.string().min(1).max(500).safeParse(formData.get("cartToken"));

  const idempotencyKey = z.uuid().safeParse(formData.get("idempotencyKey"));
  const { paymentMethod, email, addressId, market } = parsed.data;
  const delivery = (await getAddressRules()).find((c) => c.country === market);
  if (!delivery?.deliversHere) return { ok: false, error: "We don't deliver to this country yet. Choose another in the country picker.", values };
  if (address?.success && address.data.countryCode !== market) {
    return { ok: false, error: `The delivery address must be in ${delivery.name}.`, values };
  }
  try {
    const { orderToken, ...order } = await placeOrder(
      address?.success
        ? { paymentMethod, email: email || undefined, address: address.data }
        : { paymentMethod, email: email || undefined, addressId },
      idempotencyKey.success ? idempotencyKey.data : crypto.randomUUID(),
      guest && cartToken.success ? cartToken.data : null,
      market,
    );
    // The token stays in an httpOnly cookie; the browser never needs to see it.
    if (orderToken) await saveOrderToken(order.orderNumber, orderToken);
    return { ok: true, data: order };
  } catch (error) {
    if (!guest && isUnauthorized(error)) redirect(routes.login(routes.checkout()));
    return { ok: false, error: apiErrorMessage(error, "We couldn't place your order. Please try again."), values };
  }
}

export type ConfirmCodState = { error?: string } | null;

/**
 * The shopper confirms a cash-on-delivery order; unconfirmed COD orders expire.
 * orderToken comes from the email link (/orders/…?token=); otherwise the saved guest token or the session is used.
 */
export async function confirmCodAction(_prev: ConfirmCodState, formData: FormData): Promise<ConfirmCodState> {
  const orderNumber = z.string().min(1).max(60).safeParse(formData.get("orderNumber"));
  if (!orderNumber.success) return { error: "This order can't be confirmed." };
  const orderToken = z.string().min(1).max(200).safeParse(formData.get("orderToken"));
  try {
    await confirmCodOrder(orderNumber.data, orderToken.success ? orderToken.data : null);
    if (orderToken.success) await saveOrderToken(orderNumber.data, orderToken.data);
  } catch (error) {
    if (isUnauthorized(error)) redirect(routes.login(routes.trackOrder(orderNumber.data)));
    return { error: apiErrorMessage(error, "We couldn't confirm your order. Please try again.") };
  }
  redirect(routes.checkoutSuccess(orderNumber.data));
}

/** Cities of one province for the address form (public list, active cities only). */
export async function loadCitiesAction(regionId: string): Promise<City[]> {
  if (!z.uuid().safeParse(regionId).success) return [];
  try {
    return await listCities(regionId);
  } catch {
    return [];
  }
}
