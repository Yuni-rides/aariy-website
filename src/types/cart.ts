import type { ImageAsset, Money } from "./common";

/** A date range from the API ("2026-12-25" to "2027-01-01"). */
export type DateRange = { from: string; to: string };

export type CartLine = {
  variantId: string;
  productSlug: string;
  name: string;
  size: string;
  color?: string;
  quantity: number;
  /** Stock left; the stepper stops here (and at 10 per item). */
  available: number;
  unitPrice: Money;
  /** Only on sale items: the price before the sale, shown struck through. */
  regularPrice?: Money;
  lineTotal: Money;
  /** The cart API sends no image; the one saved when the item was added. */
  image?: ImageAsset;
};

export type CartCharge = { label: string; kind: string; amount: Money };

/** One box per brand: its lines, dispatch and delivery dates, and charges. */
export type CartSellerGroup = {
  brand: { id: string; name: string };
  dispatchBy?: DateRange;
  delivery?: DateRange;
  lines: CartLine[];
  charges: CartCharge[];
  subtotal: Money;
};

/** The basket as the server prices it. Totals come only from the API; the frontend never adds them up. */
export type Cart = {
  groups: CartSellerGroup[];
  totals: {
    items: Money;
    delivery: Money;
    surcharges: Money;
    tax: Money;
    duties: Money;
    grandTotal: Money;
  };
  /** Why checkout is blocked (an item sold out, too few left…). */
  problems: string[];
  canCheckout: boolean;
  /** Pieces in the basket (sum of quantities), for the header badge. */
  count: number;
};
