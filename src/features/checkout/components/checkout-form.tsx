"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { Button, ButtonLink, EmptyState, Field, Input, Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { CartSummary } from "@/features/cart/components/cart-summary";
import { ensureCartLoaded, refreshCart, useCartStore } from "@/features/cart/store/cart-store";
import { DEFAULT_COUNTRY, useLocale, useLocaleStore } from "@/features/locale/store";
import type { Province, SavedAddress } from "@/types";
import { placeOrderAction, type PlaceOrderState } from "../actions";
import { AddressFields } from "./address-fields";
import { CheckoutSection } from "./checkout-section";
import { OrderReview } from "./order-review";
import { PaymentMethods } from "./payment-methods";

type CheckoutFormProps = {
  addresses: SavedAddress[];
  provinces: Province[];
  email: string;
  /** No session: offer sign-in or guest checkout (email + new address, basket token). */
  guest?: boolean;
};

/**
 * Single-page checkout (SOW §3.6). The basket and its totals come from the API. On success:
 * card → the gateway's page (it returns to /checkout/result); cash on delivery → the confirm screen.
 */
export function CheckoutForm({ addresses, provinces, email, guest = false }: CheckoutFormProps) {
  const router = useRouter();
  const cart = useCartStore((s) => s.cart);
  const cartToken = useCartStore((s) => s.cartToken);
  const [asGuest, setAsGuest] = useState(false);
  const status = useCartStore((s) => s.status);
  const { country, currency } = useLocale();
  const setLocale = useLocaleStore((s) => s.setLocale);
  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [addressId, setAddressId] = useState(defaultAddress?.id ?? "new");
  // One key per order attempt: a retry after a network failure reuses it, so the order isn't created twice.
  const idempotencyKey = useRef<string | null>(null);
  const [state, formAction, pending] = useActionState<PlaceOrderState, FormData>(placeOrderAction, null);

  useEffect(() => {
    ensureCartLoaded();
  }, []);

  useEffect(() => {
    if (!state?.ok) return;
    const order = state.data;
    // The server emptied the basket.
    refreshCart();
    if (order.payment.method === "CARD" && order.payment.redirectUrl) window.location.assign(order.payment.redirectUrl);
    else if (order.status === "AWAITING_COD_CONFIRMATION") router.replace(routes.checkoutConfirm(order.orderNumber));
    else router.replace(routes.checkoutResult(order.orderNumber));
  }, [state, router]);

  if (!cart) {
    return status === "error" ? (
      <EmptyState title="We couldn't load your basket" description="Please refresh the page and try again." />
    ) : (
      <Skeleton className="h-[32rem] w-full rounded-card" />
    );
  }

  if (cart.groups.length === 0 && !state?.ok) {
    return (
      <EmptyState
        title="Your basket is empty"
        description="Add something you love before checking out."
        action={<ButtonLink href={routes.collection("new-in")}>Continue shopping</ButtonLink>}
      />
    );
  }

  if (guest && !asGuest && !state?.ok) {
    return (
      <div className="grid gap-8 lg:grid-cols-[1fr_26rem]">
        <div className="grid content-start gap-4 sm:grid-cols-2">
          <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-6">
            <h2 className="font-display text-2xl">Sign in</h2>
            <p className="flex-1 text-sm text-muted">
              Use your saved addresses, and find this order later under My orders. We&apos;ll email you a sign-in code.
            </p>
            <ButtonLink href={routes.login(routes.checkout())} fullWidth>
              Sign in and check out
            </ButtonLink>
          </section>
          <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-6">
            <h2 className="font-display text-2xl">Check out as a guest</h2>
            <p className="flex-1 text-sm text-muted">
              No account needed. Just your email and a delivery address; we&apos;ll email you a link to your order.
            </p>
            <Button variant="secondary" fullWidth onClick={() => setAsGuest(true)}>
              Continue as guest
            </Button>
          </section>
        </div>
        <div className="lg:sticky lg:top-8 lg:self-start">
          <CartSummary cart={cart} />
        </div>
      </div>
    );
  }

  const fieldErrors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const values = state && !state.ok ? (state.values ?? {}) : {};

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        idempotencyKey.current ??= crypto.randomUUID();
        (e.currentTarget.elements.namedItem("idempotencyKey") as HTMLInputElement).value = idempotencyKey.current;
      }}
      className="grid gap-8 lg:grid-cols-[1fr_26rem]"
      noValidate
    >
      <input type="hidden" name="idempotencyKey" defaultValue="" />
      {guest && cartToken && <input type="hidden" name="cartToken" value={cartToken} />}

      <div className="flex flex-col gap-6">
        {country !== DEFAULT_COUNTRY && (
          // The API places every order in market PK: delivery is in Pakistan only for now.
          <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning/30 bg-warning/5 p-4 text-sm">
            <p>
              We deliver within <strong className="font-medium">Pakistan</strong> only for now. You can still order to a
              Pakistani address; prices stay in {currency.code} and you are charged in PKR.
            </p>
            <Button variant="secondary" size="sm" onClick={() => setLocale(DEFAULT_COUNTRY, currency)}>
              Deliver to Pakistan
            </Button>
          </div>
        )}
        {state && !state.ok && (
          <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
            {state.error}
          </p>
        )}
        <CheckoutSection step={1} title="Delivery details">
          <div className="flex flex-col gap-4">
            {addresses.length > 0 && (
              <fieldset className="flex flex-col gap-3">
                <legend className="sr-only">Delivery address</legend>
                {addresses.map((a) => (
                  <label
                    key={a.id}
                    className="flex cursor-pointer gap-3 rounded-md border border-line p-4 text-sm has-[:checked]:border-ink has-[:checked]:bg-subtle"
                  >
                    <input
                      type="radio"
                      name="addressId"
                      value={a.id}
                      checked={addressId === a.id}
                      onChange={() => setAddressId(a.id)}
                      className="mt-1 accent-accent"
                    />
                    <span>
                      <span className="block font-medium">
                        {a.label ? `${a.label} · ` : ""}
                        {a.fullName}
                      </span>
                      <span className="block text-muted">
                        {[a.line1, a.line2, a.cityName, a.regionName ?? a.regionCode].filter(Boolean).join(", ")}
                      </span>
                      <span className="block text-muted">{a.phone}</span>
                    </span>
                  </label>
                ))}
                <label className="flex cursor-pointer items-center gap-3 rounded-md border border-line p-4 text-sm has-[:checked]:border-ink has-[:checked]:bg-subtle">
                  <input
                    type="radio"
                    name="addressId"
                    value="new"
                    checked={addressId === "new"}
                    onChange={() => setAddressId("new")}
                    className="accent-accent"
                  />
                  Deliver to a new address
                </label>
              </fieldset>
            )}
            {addresses.length === 0 && <input type="hidden" name="addressId" value="new" />}
            {addressId === "new" && <AddressFields provinces={provinces} errors={fieldErrors} values={values} />}
            <Field
              label={guest ? "Email" : "Email for the receipt (optional)"}
              name="email"
              error={fieldErrors.email}
              hint={guest ? "We send your order confirmation and a link to track it here." : undefined}
            >
              <Input
                name="email"
                type="email"
                autoComplete="email"
                required={guest}
                defaultValue={values.email ?? email}
                error={fieldErrors.email}
              />
            </Field>
          </div>
        </CheckoutSection>
        <CheckoutSection step={2} title="Payment">
          <PaymentMethods error={fieldErrors.paymentMethod} selected={values.paymentMethod} />
        </CheckoutSection>
      </div>

      <div className="flex flex-col gap-6 lg:sticky lg:top-8 lg:self-start">
        <CheckoutSection step={3} title="Review">
          <OrderReview groups={cart.groups} />
        </CheckoutSection>
        <CartSummary
          cart={cart}
          action={
            <Button type="submit" size="lg" fullWidth disabled={pending || !cart.canCheckout}>
              {pending ? "Placing order…" : "Place order"}
            </Button>
          }
        />
      </div>
    </form>
  );
}
