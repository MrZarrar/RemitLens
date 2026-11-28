import { getI18n } from "@/lib/i18n/server";
import { CaptureOptions } from "./capture-options";

export default async function Capture() {
  const { dictionary } = await getI18n();
  return <CaptureOptions d={dictionary} />;
}
