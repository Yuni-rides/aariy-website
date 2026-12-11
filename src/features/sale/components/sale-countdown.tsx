"use client";

import { useEffect, useState } from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";

/** "2d 5h", "3h 12m", "8m"; null once it has ended. */
function remaining(endsAt: string, now: number): string | null {
  const ms = Date.parse(endsAt) - now;
  if (!(ms > 0)) return null;
  const minutes = Math.ceil(ms / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

/**
 * "Ends in 2d 5h" from the sale's endsAt; ticks every minute.
 * Rendered after hydration so the server and browser clocks can't disagree.
 */
export function SaleCountdown({ endsAt, className }: { endsAt: string; className?: string }) {
  const hydrated = useHydrated();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  if (!hydrated) return <span className={cn("invisible", className)}>Ends in 0d 0h</span>;
  const left = remaining(endsAt, now);
  return (
    <span className={className}>
      <time dateTime={endsAt}>{left ? `Ends in ${left}` : "Sale ended"}</time>
    </span>
  );
}
