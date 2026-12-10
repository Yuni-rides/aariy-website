import { cacheLife, cacheTag } from "next/cache";
import { usesLiveProducts } from "@/config/env";
import { fetchLocale, fetchMarkets, type LocaleCountry, type LocaleCurrency } from "./storefront-api";

/** A "Deliver to" option: a market that is taking orders, with its default currency. */
export type DeliveryCountry = { code: string; name: string; flag: string; currency: string };
/** A "Show prices in" option. flagCountry is the country whose flag stands for it (USD → US), if any. */
export type PriceCurrency = LocaleCurrency & { flag: string; flagCountry?: string };
export type LocaleOptions = { countries: DeliveryCountry[]; currencies: PriceCurrency[] };

const PK: DeliveryCountry = { code: "PK", name: "Pakistan", flag: "🇵🇰", currency: "PKR" };
const PKR: PriceCurrency = { code: "PKR", name: "Pakistani Rupee", symbol: "Rs", decimals: 0, rate: 1, flag: "🇵🇰", flagCountry: "PK" };

/** USD → US, GBP → GB, EUR → EU: the country named by the code's first two letters, else the first one using it. */
function flagFor(currency: string, world: LocaleCountry[]): { flag: string; flagCountry?: string } {
  const prefix = currency.slice(0, 2);
  const match = world.find((c) => c.code === prefix && c.currency === currency) ?? world.find((c) => c.currency === currency);
  if (prefix === "EU") return { flag: "🇪🇺", flagCountry: "EU" };
  return match ? { flag: match.flag, flagCountry: match.code } : { flag: "" };
}

/**
 * Options for the header "Choose your location" picker, fetched once and cached:
 * "Deliver to" from GET /store/markets (acceptingOrders only; flags looked up in /store/locale),
 * "Show prices in" from GET /store/locale currencies[]. Falls back to Pakistan / PKR.
 */
export async function getLocaleOptions(): Promise<LocaleOptions> {
  "use cache";
  cacheLife("hours");
  cacheTag("locale");
  if (!usesLiveProducts) return { countries: [PK], currencies: [PKR] };
  try {
    const [markets, locale] = await Promise.all([fetchMarkets(), fetchLocale()]);
    const countries = markets
      .filter((m) => m.acceptingOrders)
      .map((m) => ({
        code: m.code,
        name: m.name,
        currency: m.currency,
        flag: locale.countries.find((c) => c.code === m.code)?.flag ?? "",
      }));
    const currencies = locale.currencies
      .filter((c) => c.rate > 0)
      .map((c) => ({ ...c, ...flagFor(c.code, locale.countries) }));
    return {
      countries: countries.length ? countries : [PK],
      currencies: currencies.length ? currencies : [PKR],
    };
  } catch {
    return { countries: [PK], currencies: [PKR] };
  }
}
