"use client";

import { useEffect } from "react";
import { Button, ButtonLink, EmptyState, Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { ensureCartLoaded, useCartStore } from "../store/cart-store";
import { CartSellerGroup } from "./cart-seller-group";
import { CartSummary } from "./cart-summary";

export function CartView() {
  const cart = useCartStore((s) => s.cart);
  const status = useCartStore((s) => s.status);
  const error = useCartStore((s) => s.error);
  const load = useCartStore((s) => s.load);

  useEffect(() => {
    ensureCartLoaded();
  }, []);

  if (!cart) {
    if (status === "error") {
      return (
        <EmptyState
          title="We couldn't load your basket"
          description={error ?? "Please try again."}
          action={<Button onClick={() => load()}>Try again</Button>}
        />
      );
    }
    return <Skeleton className="h-80 w-full rounded-card" />;
  }

  if (cart.groups.length === 0) {
    return (
      <EmptyState
        title="Your basket is empty"
        description="Browse new arrivals from our verified brands."
        action={<ButtonLink href={routes.collection("new-in")}>Shop New In</ButtonLink>}
      />
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
      <div className="flex flex-col gap-6">
        {error && (
          <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger">
            {error}
          </p>
        )}
        {cart.groups.map((group) => (
          <CartSellerGroup key={group.brand.id} group={group} />
        ))}
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <CartSummary
          cart={cart}
          action={
            cart.canCheckout ? (
              <ButtonLink href={routes.checkout()} size="lg" fullWidth>
                Checkout
              </ButtonLink>
            ) : (
              <Button size="lg" fullWidth disabled>
                Checkout
              </Button>
            )
          }
        />
      </div>
    </div>
  );
}
