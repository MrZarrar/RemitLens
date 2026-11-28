import { getI18n } from "@/lib/i18n/server";
import { ConfirmForm } from "./confirm-form";

export default async function Confirm({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { dictionary, lang } = await getI18n();
  const manual = (await searchParams).mode === "manual";
  return <ConfirmForm key={manual ? "manual" : "receipt"} d={dictionary} lang={lang} manual={manual} />;
}
