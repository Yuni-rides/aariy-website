import { cookies } from "next/headers";
import { cookieOptions } from "./session-cookies";

/**
 * Guest orders: POST /store/checkout returns an orderToken that opens that one order
 * (X-Order-Token). It's kept in an httpOnly cookie, not localStorage, so server-rendered
 * pages such as /checkout/result (the card gateway's return, which carries no token) can use it.
 * Holds the most recent few orders as { orderNumber: token }.
 */
const ORDER_TOKENS_COOKIE = "aariy_orders";
const KEEP = 10;

async function readAll(): Promise<Record<string, string>> {
  const raw = (await cookies()).get(ORDER_TOKENS_COOKIE)?.value;
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export async function getOrderToken(orderNumber: string): Promise<string | undefined> {
  const token = (await readAll())[orderNumber];
  return typeof token === "string" && token ? token : undefined;
}

/** Server actions only (cookies can't be set while a page renders). */
export async function saveOrderToken(orderNumber: string, token: string) {
  const all = await readAll();
  delete all[orderNumber];
  const kept = Object.entries(all).slice(-(KEEP - 1));
  (await cookies()).set(ORDER_TOKENS_COOKIE, JSON.stringify(Object.fromEntries([...kept, [orderNumber, token]])), cookieOptions());
}
