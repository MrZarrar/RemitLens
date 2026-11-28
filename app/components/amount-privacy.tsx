"use client";
import { createContext, useContext } from "react";
import type { Dictionary } from "@/lib/i18n/server";
export const AmountPrivacyContext = createContext(false);
export const useHiddenAmounts = () => useContext(AmountPrivacyContext);
export function PrivateAmounts({d,children}:{d:Dictionary;children?:React.ReactNode}) {
  return useHiddenAmounts() ? <p className="amounts-hidden" role="status">{d.amountsHidden}</p> : <>{children}</>;
}
