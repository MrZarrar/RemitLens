import { getI18n } from "@/lib/i18n/server";
import { samplePassbookEntries } from "@/lib/sample-data";
import { PassbookView } from "./passbook-view";

export default async function Passbook() {
  const { dictionary: d, lang } = await getI18n();
  return <PassbookView d={d} lang={lang} sample={samplePassbookEntries} />;
}
