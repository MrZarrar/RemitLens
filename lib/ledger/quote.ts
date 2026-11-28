export function quotePreview(principal: number, fee: number, quotedRate: number) {
  if (![principal,fee,quotedRate].every(Number.isFinite) || principal <= 0 || fee < 0 || quotedRate <= 0) return null;
  const payout = principal * quotedRate;
  const totalPaid = principal + fee;
  if (![payout,totalPaid].every(Number.isFinite)) return null;
  return { payout, totalPaid, effectiveRate: payout / totalPaid };
}
