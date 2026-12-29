"use client";

import { useCurrency, CURRENCIES } from "@/lib/currency";
import { cn } from "@/lib/utils";

export function CurrencySwitcher({ variant = "default" }: { variant?: "default" | "hero" }) {
  const { currency, setCurrency } = useCurrency();

  return (
    <select
      value={currency}
      onChange={(e) => setCurrency(e.target.value as typeof currency)}
      className={cn(
        "rounded-lg border px-2.5 py-1.5 text-sm font-medium shadow-sm transition focus:outline-none focus:ring-1",
        variant === "hero"
          ? "border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 focus:ring-white/50"
          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 focus:border-blue-500 focus:ring-blue-500"
      )}
      aria-label="Select currency"
    >
      {CURRENCIES.map((c) => (
        <option key={c.code} value={c.code} className="text-slate-900">
          {c.label}
        </option>
      ))}
    </select>
  );
}
