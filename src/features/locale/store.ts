"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useHydrated } from "@/hooks/use-hydrated";
import { BASE_CURRENCY, formatPrice, type DisplayCurrency } from "@/lib/money";
import type { Money } from "@/types";

/**
 * The country and currency picked in the header ("PK / PKR"), kept in localStorage.
 * They are chosen separately: picking a country suggests its currency, but any currency
 * can be picked. Products stay the same everywhere (the API is called with market=ALL);
 * only prices are converted, in the browser, with the saved rate.
 */
type LocaleState = {
  /** Deliver-to country code. */
  country: string;
  currency: DisplayCurrency;
  setLocale: (country: string, currency: DisplayCurrency) => void;
};

export const DEFAULT_COUNTRY = "PK";

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      country: DEFAULT_COUNTRY,
      currency: BASE_CURRENCY,
      setLocale: (country, currency) => set({ country, currency }),
    }),
    {
      name: "aariy-locale",
      storage: createJSONStorage(() => localStorage),
      // v1 kept a per-country `from` map; start over at PK / PKR.
      version: 2,
      migrate: () => ({ country: DEFAULT_COUNTRY, currency: BASE_CURRENCY }) as LocaleState,
    },
  ),
);

/** The saved country and currency; PK / PKR on the server and in the first render, so the HTML matches. */
export function useLocale(): { country: string; currency: DisplayCurrency } {
  const country = useLocaleStore((s) => s.country);
  const currency = useLocaleStore((s) => s.currency);
  return useHydrated() ? { country, currency } : { country: DEFAULT_COUNTRY, currency: BASE_CURRENCY };
}

/** formatPrice bound to the shopper's currency. */
export function useFormatPrice(): (price: Money) => string {
  const { currency } = useLocale();
  return (price) => formatPrice(price, currency);
}
