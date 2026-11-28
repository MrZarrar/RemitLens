import { getI18n } from "@/lib/i18n/server";
import { ConfirmForm } from "./confirm-form";

export default async function Confirm() {
  const { dictionary, lang } = await getI18n();
  return <ConfirmForm d={dictionary} lang={lang} />;
}
