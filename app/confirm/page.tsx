import { loadBrokerDirectory } from "@/lib/broker-directory";
import { getI18n } from "@/lib/i18n/server";
import { ConfirmForm } from "./confirm-form";

export default async function Confirm({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const directory = loadBrokerDirectory();
  const [{ dictionary, lang }, { mode }] = await Promise.all([getI18n(), searchParams]);
  const manual = mode === "manual";
  return <ConfirmForm key={manual ? "manual" : "receipt"} d={dictionary} lang={lang} manual={manual} directory={directory} />;
}
