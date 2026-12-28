"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { API_BASE } from "@/lib/api";

export const CURRENCIES = [
  { code: "PKR", symbol: "Rs.", label: "PKR (₨)" },
  { code: "USD", symbol: "$", label: "USD ($)" },
  { code: "EUR", symbol: "€", label: "EUR (€)" },
  { code: "GBP", symbol: "£", label: "GBP (£)" },
  { code: "AED", symbol: "AED", label: "AED" },
  { code: "SAR", symbol: "SAR", label: "SAR" },
  { code: "CAD", symbol: "C$", label: "CAD (C$)" },
  { code: "AUD", symbol: "A$", label: "AUD (A$)" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

interface CurrencyCtx {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  convert: (pkr: number) => number;
  formatConverted: (pkr: number) => string;
}

const CurrencyContext = createContext<CurrencyCtx>({
  currency: "PKR",
  setCurrency: () => {},
  convert: (v) => v,
  formatConverted: (v) => `Rs. ${v.toLocaleString("en-PK")}`,
});

const LS_KEY = "bazarnagar_currency";

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("PKR");
  const [rates, setRates] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(LS_KEY);
    if (saved && CURRENCIES.some((c) => c.code === saved)) {
      setCurrencyState(saved as CurrencyCode);
    }
  }, []);

  useEffect(() => {
    if (currency === "PKR") return;
    if (rates) return;
    fetch(`${API_BASE}/public/exchange-rates`)
      .then((r) => r.json())
      .then((d) => { if (d.rates) setRates(d.rates); })
      .catch(() => {});
  }, [currency, rates]);

  const setCurrency = useCallback((c: CurrencyCode) => {
    setCurrencyState(c);
    localStorage.setItem(LS_KEY, c);
  }, []);

  const convert = useCallback(
    (pkr: number): number => {
      if (currency === "PKR" || !rates?.[currency]) return pkr;
      return Math.round(pkr * rates[currency] * 100) / 100;
    },
    [currency, rates]
  );

  const formatConverted = useCallback(
    (pkr: number): string => {
      if (currency === "PKR" || !rates?.[currency]) {
        return `Rs. ${pkr.toLocaleString("en-PK")}`;
      }
      const converted = Math.round(pkr * rates[currency] * 100) / 100;
      const info = CURRENCIES.find((c) => c.code === currency)!;
      const decimals = Number.isInteger(converted) ? 0 : 2;
      return `${info.symbol} ${converted.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: 2 })}`;
    },
    [currency, rates]
  );

  return (
    <CurrencyContext value={{ currency, setCurrency, convert, formatConverted }}>
      {children}
    </CurrencyContext>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
