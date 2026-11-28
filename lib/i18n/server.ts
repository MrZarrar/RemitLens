import { cookies } from "next/headers";
import { cache } from "react";
import en from "./en.json";
import my from "./my.json";

export type Dictionary = typeof en;
export type Language = "en" | "my";

export const getI18n = cache(async () => {
  const lang: Language = (await cookies()).get("lang")?.value === "my" ? "my" : "en";
  // Keep the source copy intact while displaying all numbers with Latin digits.
  const dictionary = Object.fromEntries(
    Object.entries(lang === "my" ? my : en).map(([key, value]) => [
      key, value.replace(/[၀-၉]/g, (digit) => String(digit.charCodeAt(0) - 0x1040)),
    ]),
  ) as Dictionary;
  return { lang, dictionary };
});
