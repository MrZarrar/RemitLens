import type { Language } from "./server";

export function formatNumber(value: number | null, digits = 2, signed = false) {
  if (value === null || !Number.isFinite(value)) return "−";
  return new Intl.NumberFormat("en-GB", {
    maximumFractionDigits: digits,
    signDisplay: signed ? "exceptZero" : "auto",
  }).format(value);
}

// Our own month names: browsers differ on Burmese date data, which breaks hydration and reads inconsistently.
const months: Record<Language, string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  my: ["ဇန်နဝါရီ", "ဖေဖော်ဝါရီ", "မတ်", "ဧပြီ", "မေ", "ဇွန်", "ဇူလိုင်", "ဩဂုတ်", "စက်တင်ဘာ", "အောက်တိုဘာ", "နိုဝင်ဘာ", "ဒီဇင်ဘာ"],
};

function parts(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return { year, month: month - 1, day };
}

// en: "3 Nov 2026". my: "2026 နိုဝင်ဘာ 3" (year, month, day, as Burmese dates are written).
export function formatDate(value: string, lang: Language) {
  const { year, month, day } = parts(value);
  if (!year || !months[lang][month] || !day) return value;
  return lang === "my" ? `${year} ${months.my[month]} ${day}` : `${day} ${months.en[month]} ${year}`;
}

export function formatDateRange(from: string, to: string, lang: Language) {
  const a = parts(from);
  const b = parts(to);
  if (a.year === b.year && a.month === b.month) {
    const m = months[lang][a.month];
    return lang === "my" ? `${a.year} ${m} ${a.day}–${b.day}` : `${a.day}–${b.day} ${m} ${a.year}`;
  }
  return `${formatDate(from, lang)}–${formatDate(to, lang)}`;
}
