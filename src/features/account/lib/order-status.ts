import type { OrderStatus } from "@/types";

export type Tone = "neutral" | "accent" | "success" | "warning" | "danger";

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone }> = {
  AWAITING_COD_CONFIRMATION: { label: "Needs your confirmation", tone: "warning" },
  PENDING_PAYMENT: { label: "Awaiting payment", tone: "warning" },
  CONFIRMED: { label: "Confirmed", tone: "neutral" },
  PARTIALLY_FULFILLED: { label: "Partly delivered", tone: "accent" },
  COMPLETED: { label: "Completed", tone: "success" },
  CANCELLED: { label: "Cancelled", tone: "danger" },
  EXPIRED: { label: "Expired", tone: "danger" },
};

/** The buyer can still cancel before any brand dispatches. */
export const CANCELLABLE: OrderStatus[] = ["AWAITING_COD_CONFIRMATION", "PENDING_PAYMENT", "CONFIRMED"];

const SUB_ORDER_TONE: Record<string, Tone> = {
  DELIVERED: "success",
  COMPLETED: "success",
  DISPATCHED: "accent",
  SHIPPED: "accent",
  IN_TRANSIT: "accent",
  OUT_FOR_DELIVERY: "accent",
  CANCELLED: "danger",
  REJECTED: "danger",
  RETURNED: "warning",
  ON_HOLD: "warning",
};

/** A brand's part of the order: free text from the API (ACCEPTED, DISPATCHED…). */
export function subOrderStatus(status: string): { label: string; tone: Tone } {
  const key = status.toUpperCase();
  const label = key.charAt(0) + key.slice(1).toLowerCase().replaceAll("_", " ");
  return { label, tone: SUB_ORDER_TONE[key] ?? "neutral" };
}

/** A return can be requested until returnWindowEndsAt. */
export function canReturn(returnWindowEndsAt?: string): boolean {
  return Boolean(returnWindowEndsAt) && new Date(returnWindowEndsAt!).getTime() > Date.now();
}

const titleCase = (value: string) => {
  const s = value.toLowerCase().replaceAll("_", " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};
export { titleCase };
