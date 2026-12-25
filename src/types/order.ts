import type { DateRange } from "./cart";
import type { Money } from "./common";

export type PaymentMethod = "COD" | "CARD";

export type OrderStatus =
  | "AWAITING_COD_CONFIRMATION"
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "PARTIALLY_FULFILLED"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED";

export type OrderSummary = {
  orderNumber: string;
  status: OrderStatus;
  placedAt: string;
  brands: number;
  total: Money;
};

export type OrderItem = {
  orderLineId: string;
  name: string;
  size?: string;
  color?: string;
  quantity: number;
  unitPrice: Money;
};

export type Tracking = {
  courier: string;
  trackingNumber: string;
  url?: string;
  status: string;
  /** Shown to the buyer when the parcel is held, e.g. "Address incomplete". */
  message?: string;
};

/** One brand's part of an order, with its own status and tracking. */
export type SubOrder = {
  subOrderNumber: string;
  brand: string;
  /** Free text from the API: ACCEPTED, DISPATCHED, DELIVERED… */
  status: string;
  dispatchBy?: string | DateRange;
  deliveryRange?: DateRange;
  /** Returns can be requested until then. */
  returnWindowEndsAt?: string;
  total: Money;
  items: OrderItem[];
  tracking: Tracking[];
};

export type Order = {
  orderNumber: string;
  status: OrderStatus;
  placedAt: string;
  paymentMethod: PaymentMethod;
  market: string;
  total: Money;
  delivery: { name: string; city: string; region: string; country: string };
  subOrders: SubOrder[];
};

/** POST /store/checkout reply. */
export type PlacedOrder = {
  orderNumber: string;
  status: OrderStatus;
  grandTotal: Money;
  payment: { method: PaymentMethod; reference: string | null; redirectUrl: string | null };
  nextStep?: string;
  /** Guest orders only: opens this order without signing in (X-Order-Token). Kept server-side. */
  orderToken?: string | null;
};

export type ReturnReason = "WRONG_SIZE" | "DAMAGED" | "NOT_AS_DESCRIBED" | "OTHER";
export type RefundMethod = "ORIGINAL_CARD" | "BANK_TRANSFER" | "WALLET";

export type ReturnCase = {
  caseNumber: string;
  orderNumber?: string;
  status: string;
  reason?: string;
  createdAt?: string;
  items: { name: string; quantity: number }[];
  refund?: Money;
};
