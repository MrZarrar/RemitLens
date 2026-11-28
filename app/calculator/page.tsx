import { getI18n } from "@/lib/i18n/server";
import { QuoteCalculator } from "./quote-calculator";
export default async function Calculator() {
  const {dictionary} = await getI18n();
  return <QuoteCalculator d={dictionary} />;
}
