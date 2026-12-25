import type { CurrencyCode, Money } from "@/types";

/** Minor units per major unit. PKR has 100 paisa, even though prices display without decimals. */
const MINOR_UNITS: Record<CurrencyCode, number> = {
  PKR: 100,
  AED: 100,
  GBP: 100,
  USD: 100,
  CAD: 100,
};

const LOCALE: Record<CurrencyCode, string> = {
  PKR: "en-PK",
  AED: "en-AE",
  GBP: "en-GB",
  USD: "en-US",
  CAD: "en-CA",
};

export function money(amount: number, currency: CurrencyCode = "PKR"): Money {
  return { amount: Math.round(amount), currency };
}

export function toMajor(value: Money): number {
  return value.amount / MINOR_UNITS[value.currency];
}

export function formatMoney(value: Money): string {
  return new Intl.NumberFormat(LOCALE[value.currency], {
    style: "currency",
    currency: value.currency,
    currencyDisplay: "code",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(toMajor(value));
}

export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) throw new Error("Cannot add money in different currencies");
  return { amount: a.amount + b.amount, currency: a.currency };
}

export function multiplyMoney(value: Money, qty: number): Money {
  return { amount: value.amount * qty, currency: value.currency };
}

export function sumMoney(values: Money[], currency: CurrencyCode = "PKR"): Money {
  return values.reduce(addMoney, money(0, currency));
}

export function discountPercent(price: Money, compareAt?: Money): number | null {
  if (!compareAt || compareAt.amount <= price.amount) return null;
  return Math.round(((compareAt.amount - price.amount) / compareAt.amount) * 100);
}

/** The currency prices are shown in, picked in the header from GET /store/locale `currencies[]`. */
export type DisplayCurrency = {
  code: string;
  symbol: string;
  decimals: number;
  /** How much of this currency 1 PKR is worth (USD 0.0036); API prices are PKR. */
  rate: number;
};

/** Nothing picked: PKR as the API sends it. */
export const BASE_CURRENCY: DisplayCurrency = { code: "PKR", symbol: "Rs", decimals: 0, rate: 1 };

/**
 * A price in the shopper's currency: (amountMinor / 100) × rate, with the currency symbol in front.
 * Example: 450000 (PKR 4,500) at USD rate 0.0036 → "$16.20". Use it for every price on the site.
 */
export function formatPrice(price: Money, currency: DisplayCurrency = BASE_CURRENCY): string {
  // Prices are PKR; anything else (none today) is shown as it came.
  if (price.currency !== "PKR" || !(currency.rate > 0)) return formatMoney(price);
  const value = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals,
  }).format(toMajor(price) * currency.rate);
  // "Rs 4,500" and "AED 16.20" take a space; "$16.20" and "£12.80" don't.
  return /^[A-Za-z]+$/.test(currency.symbol) ? `${currency.symbol} ${value}` : `${currency.symbol}${value}`;
}

/** An amount the shopper typed in their currency back to PKR (major units) for minPrice / maxPrice: value / rate. */
export function toBaseAmount(amount: number, currency: DisplayCurrency = BASE_CURRENCY): number {
  return currency.rate > 0 ? amount / currency.rate : amount;
}
