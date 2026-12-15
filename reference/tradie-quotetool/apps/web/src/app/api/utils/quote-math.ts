// Shared quote maths — used by the API and mirrored on screens for live totals.

export type QuoteLineItem = {
  description: string;
  kind: 'labour' | 'material' | 'fee' | 'other';
  unit: string;
  quantity: number;
  unit_price: number;
  apply_markup?: boolean;
  discount?: number;
};

export type TradieRateSettings = {
  call_out_fee?: number | string | null;
  minimum_charge?: number | string | null;
  materials_markup_percent?: number | string | null;
  gst_registered?: boolean;
  gst_percent?: number | string | null;
};

export function toNum(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''));
  return Number.isFinite(n) ? n : fallback;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function money(n: number): string {
  return `$${round2(n).toFixed(2)}`;
}

export type QuoteTotals = {
  labour: number;
  materials: number;
  other: number;
  callOutFee: number;
  discounts: number;
  minimumApplied: boolean;
  subtotal: number;
  gstPercent: number;
  gstAmount: number;
  total: number;
};

/**
 * Single source of truth for estimate maths:
 * call-out fee + labour + materials (with markup) + other, minus line discounts,
 * topped up to the minimum charge if needed, then GST on top if registered.
 */
export function computeTotals(
  items: QuoteLineItem[],
  settings: TradieRateSettings | null | undefined
): QuoteTotals {
  const callOutFee = round2(toNum(settings?.call_out_fee));
  const markupPct = toNum(settings?.materials_markup_percent, 0);
  const gstPct = settings?.gst_registered ? toNum(settings?.gst_percent, 10) : 0;
  const minCharge = round2(toNum(settings?.minimum_charge));

  let labour = 0;
  let materials = 0;
  let other = 0;
  let discounts = 0;

  for (const item of items ?? []) {
    const qty = toNum(item.quantity);
    const price = toNum(item.unit_price);
    let amount = qty * price;
    if (item.apply_markup) amount = amount * (1 + markupPct / 100);
    const disc = toNum(item.discount);
    amount -= disc;
    discounts += disc;
    if (item.kind === 'labour') labour += amount;
    else if (item.kind === 'material') materials += amount;
    else other += amount;
  }

  let subtotal = labour + materials + other + callOutFee;
  const minimumApplied = minCharge > 0 && subtotal < minCharge;
  if (minimumApplied) subtotal = minCharge;

  const gstAmount = round2((subtotal * gstPct) / 100);
  return {
    labour: round2(labour),
    materials: round2(materials),
    other: round2(other),
    callOutFee,
    discounts: round2(discounts),
    minimumApplied,
    subtotal: round2(subtotal),
    gstPercent: gstPct,
    gstAmount,
    total: round2(subtotal + gstAmount),
  };
}
