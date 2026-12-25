"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDownIcon } from "@/components/icons";
import { useLocale, useLocaleStore } from "@/features/locale/store";
import type { DisplayCurrency } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { LocaleOptions, PriceCurrency } from "@/services/locale.service";

function Flag({ code, className }: { code: string; className?: string }) {
  return (
    // The API's emoji flags show as letters on Windows ("us"), so the flag is a small image beside the select.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://flagcdn.com/${code.toLowerCase()}.svg`}
      alt=""
      width={20}
      height={15}
      loading="lazy"
      className={cn("h-[15px] w-5 shrink-0 rounded-[3px] object-cover ring-1 ring-black/10", className)}
    />
  );
}

function FlagSelect({
  id,
  label,
  flag,
  mark,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  /** Country code for the flag image; when missing, `mark` (e.g. a currency symbol) is shown instead. */
  flag?: string;
  mark?: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-muted">
        {label}
      </label>
      <div className="relative">
        {flag ? (
          <Flag code={flag} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" />
        ) : (
          <span className="pointer-events-none absolute left-4 top-1/2 w-5 -translate-y-1/2 text-center text-sm font-semibold">
            {mark}
          </span>
        )}
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-14 w-full appearance-none rounded-card border border-line bg-surface pl-12 pr-11 text-base outline-none focus-visible:border-ink"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon
          width={18}
          height={18}
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
        />
      </div>
    </div>
  );
}

const toDisplay = ({ code, symbol, decimals, rate }: PriceCurrency): DisplayCurrency => ({ code, symbol, decimals, rate });

/**
 * Header "PK / PKR" button opening "Choose your location". "Deliver to" lists the markets taking
 * orders; picking one sets "Show prices in" to its currency, which the shopper can still change.
 * Save keeps both in localStorage; prices re-render with the new rate and nothing reloads.
 */
export function MarketPicker({ countries, currencies }: LocaleOptions) {
  const { country, currency } = useLocale();
  const setLocale = useLocaleStore((s) => s.setLocale);
  const [open, setOpen] = useState(false);
  const [countryCode, setCountryCode] = useState(country);
  const [currencyCode, setCurrencyCode] = useState(currency.code);
  const ref = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const draftCurrency = currencies.find((c) => c.code === currencyCode);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // The saved rate is from the day it was picked; switch to today's rate from the API.
  const fresh = currencies.find((c) => c.code === currency.code);
  useEffect(() => {
    if (fresh && fresh.rate !== currency.rate) setLocale(country, toDisplay(fresh));
  }, [fresh, currency.rate, country, setLocale]);

  const toggle = () => {
    setCountryCode(country);
    setCurrencyCode(currency.code);
    setOpen((o) => !o);
  };

  const pickCountry = (code: string) => {
    setCountryCode(code);
    const suggested = countries.find((c) => c.code === code)?.currency;
    if (suggested && currencies.some((c) => c.code === suggested)) setCurrencyCode(suggested);
  };

  const save = () => {
    if (draftCurrency) setLocale(countryCode, toDisplay(draftCurrency));
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Location and currency: ${country}, ${currency.code}`}
        className="inline-flex h-11 items-center gap-2 rounded-full px-2.5 text-sm font-semibold hover:bg-subtle"
      >
        <Flag code={country} />
        <span className="hidden whitespace-nowrap lg:inline">
          {country} / {currency.code}
        </span>
        <ChevronDownIcon width={14} height={14} className={cn("transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Choose your location"
          className="absolute right-0 top-full z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-card border border-line bg-surface shadow-lg"
        >
          <h2 className="border-b border-line px-5 py-4 text-center text-lg font-semibold">Choose your location</h2>
          <div className="space-y-5 px-5 py-5">
            <FlagSelect
              id={`${panelId}-country`}
              label="Deliver to"
              flag={countryCode}
              value={countryCode}
              onChange={pickCountry}
              options={countries.map((c) => ({ value: c.code, label: `${c.code} ${c.name}` }))}
            />
            <FlagSelect
              id={`${panelId}-currency`}
              label="Show prices in"
              flag={draftCurrency?.flagCountry}
              mark={draftCurrency?.symbol}
              value={currencyCode}
              onChange={setCurrencyCode}
              options={currencies.map((c) => ({
                value: c.code,
                label: `${c.code} – ${c.name}`,
              }))}
            />
          </div>
          <div className="border-t border-line p-5">
            <button
              type="button"
              onClick={save}
              className="h-12 w-full rounded-card bg-ink text-base font-semibold text-bg transition-colors hover:bg-ink/85"
            >
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
