import type { Dictionary } from "@/lib/i18n/server";
import { formatNumber } from "@/lib/i18n/format";

export function PaymentBreakdown({d, principal, fee, promised, received}: {
  d: Dictionary; principal: number | null; fee: number | null; promised: number | null; received: number | null;
}) {
  const total = principal !== null && fee !== null ? principal + fee : null;
  const rows = [[d.fieldBahtPaid,principal,"THB"],[d.fieldFee,fee,"THB"],[d.totalPaid,total,"THB"],
    [d.fieldKyatPromised,promised,"MMK"],[d.fieldKyatReceived,received,"MMK"]] as const;
  return <dl className="payment-breakdown">{rows.map(([label,value,unit]) =>
    <div key={label}><dt>{label}</dt><dd>{formatNumber(value)} {unit}</dd></div>)}</dl>;
}
