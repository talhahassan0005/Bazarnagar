import type { ReactNode } from "react";
import { CurrencyProvider } from "@/lib/currency";

export default function StoreLayout({ children }: { children: ReactNode }) {
  return <CurrencyProvider>{children}</CurrencyProvider>;
}
