// pricing.ts — single source of truth for job templates and quote maths.
// Used by the API routes and mirrored on screens for live totals.
// No AI, no market data: template figures are editable starting points the
// tradie must confirm, never presented as market prices.

export const TRADES = [
  { id: 'plumber', label: 'Plumber' },
  { id: 'electrician', label: 'Electrician' },
  { id: 'painter', label: 'Painter' },
  { id: 'carpenter', label: 'Carpenter' },
  { id: 'landscaper', label: 'Landscaper' },
  { id: 'cleaner', label: 'Cleaner' },
  { id: 'handyman', label: 'Handyman' },
  { id: 'tiler', label: 'Tiler' },
  { id: 'roofer', label: 'Roofer' },
  { id: 'fencer', label: 'Fencer' },
] as const;

export type TradeId = (typeof TRADES)[number]['id'];

export const UNITS = ['hour', 'each', 'metre', 'square metre', 'day'] as const;
export type Unit = (typeof UNITS)[number];

export const ESTIMATE_ONLY_LINE = 'Estimate only. Final price may change after inspection.';

export type PricingLine = {
  description: string;
  kind: 'labour' | 'material' | 'fee' | 'other';
  unit: Unit | string;
  quantity: number;
  unit_price: number;
  apply_markup?: boolean;
  discount?: number;
  note?: string;
};

export type RateSettings = {
  hourly_rate?: number | string | null;
  call_out_fee?: number | string | null;
  minimum_charge?: number | string | null;
  materials_markup_percent?: number | string | null;
  gst_registered?: boolean;
  gst_percent?: number | string | null;
};

// ---------------------------------------------------------------------------
// Job templates: inputs + formulas for common jobs. Every figure is a
// sensible default the tradie confirms and edits — not a market price.
// ---------------------------------------------------------------------------

export type TemplateInput = {
  key: string;
  label: string;
  unit: Unit | string;
  default_value: number;
  min?: number;
  max?: number;
  step?: number;
};

export type JobTemplate = {
  id: string;
  trade: TradeId;
  name: string;
  summary: string;
  inputs: TemplateInput[];
  /** Builds line items from the tradie's inputs and rate settings. */
  build: (inputs: Record<string, number>, rates: RateSettings) => PricingLine[];
};

function hourly(hours: number, rates: RateSettings, label: string): PricingLine {
  return {
    description: label,
    kind: 'labour',
    unit: 'hour',
    quantity: hours,
    unit_price: toNum(rates.hourly_rate, 80),
  };
}

function material(
  label: string,
  qty: number,
  unitPrice: number,
  unit: Unit | string = 'each'
): PricingLine {
  return {
    description: label,
    kind: 'material',
    unit,
    quantity: qty,
    unit_price: unitPrice,
    apply_markup: true,
  };
}

function extra(label: string, qty: number, unitPrice: number): PricingLine {
  return { description: label, kind: 'other', unit: 'each', quantity: qty, unit_price: unitPrice };
}

export const JOB_TEMPLATES: JobTemplate[] = [
  // --- Plumber (3) ---
  {
    id: 'plumb-tap',
    trade: 'plumber',
    name: 'Replace a tap',
    summary: 'Swap a leaking or worn tap or mixer.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 1,
        min: 0.5,
        max: 4,
        step: 0.25,
      },
      { key: 'taps', label: 'Number of taps', unit: 'each', default_value: 1, min: 1, max: 10 },
      {
        key: 'tap_cost',
        label: 'Tap cost each',
        unit: 'each',
        default_value: 60,
        min: 20,
        max: 500,
        step: 5,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — replace tap / mixer'),
      material('New tap or mixer', i.taps, i.tap_cost),
    ],
  },
  {
    id: 'plumb-drain',
    trade: 'plumber',
    name: 'Unblock a drain',
    summary: 'Clear a blocked drain with a drain machine.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 1.5,
        min: 0.5,
        max: 6,
        step: 0.25,
      },
      {
        key: 'machine_hire',
        label: 'Drain machine hire',
        unit: 'day',
        default_value: 80,
        min: 0,
        max: 400,
        step: 10,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — locate and clear blockage'),
      extra('Drain machine hire', 1, i.machine_hire),
    ],
  },
  {
    id: 'plumb-hws',
    trade: 'plumber',
    name: 'Hot water service swap',
    summary: 'Remove the old unit and install a new hot water service.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 4,
        min: 2,
        max: 8,
        step: 0.5,
      },
      {
        key: 'unit_cost',
        label: 'Hot water unit cost',
        unit: 'each',
        default_value: 1200,
        min: 500,
        max: 4000,
        step: 50,
      },
      {
        key: 'fittings',
        label: 'Valves and fittings cost',
        unit: 'each',
        default_value: 150,
        min: 0,
        max: 800,
        step: 10,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — remove old unit, install new'),
      material('Hot water unit (supply)', 1, i.unit_cost),
      material('Valves and fittings', 1, i.fittings),
    ],
  },
  // --- Electrician (3) ---
  {
    id: 'elec-pp',
    trade: 'electrician',
    name: 'Add a power point',
    summary: 'Install a new single or double power point.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 1.5,
        min: 0.5,
        max: 4,
        step: 0.25,
      },
      {
        key: 'points',
        label: 'Number of power points',
        unit: 'each',
        default_value: 1,
        min: 1,
        max: 10,
      },
      {
        key: 'point_cost',
        label: 'Power point cost each',
        unit: 'each',
        default_value: 35,
        min: 10,
        max: 200,
        step: 5,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — install power point(s)'),
      material('Power point outlet', i.points, i.point_cost),
    ],
  },
  {
    id: 'elec-light',
    trade: 'electrician',
    name: 'Install a light fitting',
    summary: 'Swap or install a light fitting.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 1.5,
        min: 0.5,
        max: 4,
        step: 0.25,
      },
      {
        key: 'lights',
        label: 'Number of fittings',
        unit: 'each',
        default_value: 1,
        min: 1,
        max: 12,
      },
      {
        key: 'light_cost',
        label: 'Fitting cost each',
        unit: 'each',
        default_value: 80,
        min: 20,
        max: 600,
        step: 5,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — install light fitting(s)'),
      material('Light fitting (supply)', i.lights, i.light_cost),
    ],
  },
  {
    id: 'elec-board',
    trade: 'electrician',
    name: 'Switchboard check',
    summary: 'Inspect the switchboard and safety switches.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 2,
        min: 1,
        max: 5,
        step: 0.5,
      },
      {
        key: 'rcbo',
        label: 'Safety switches to add',
        unit: 'each',
        default_value: 0,
        min: 0,
        max: 8,
      },
      {
        key: 'rcbo_cost',
        label: 'Safety switch cost each',
        unit: 'each',
        default_value: 180,
        min: 0,
        max: 600,
        step: 10,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — switchboard inspection and safety check'),
      ...(i.rcbo > 0 ? [material('Safety switch (RCBO)', i.rcbo, i.rcbo_cost)] : []),
    ],
  },
  // --- Painter (2) ---
  {
    id: 'paint-room',
    trade: 'painter',
    name: 'Paint a room',
    summary: 'Prep, cut in and two coats for one room.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 8,
        min: 2,
        max: 24,
        step: 0.5,
      },
      {
        key: 'paint_cost',
        label: 'Paint cost',
        unit: 'each',
        default_value: 180,
        min: 50,
        max: 800,
        step: 10,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — prep, cut in and two coats'),
      material('Paint (walls and ceiling)', 1, i.paint_cost),
    ],
  },
  {
    id: 'paint-ext',
    trade: 'painter',
    name: 'Paint exterior',
    summary: 'Exterior walls, prep and two coats.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 24,
        min: 8,
        max: 60,
        step: 1,
      },
      {
        key: 'paint_cost',
        label: 'Exterior paint cost',
        unit: 'each',
        default_value: 450,
        min: 100,
        max: 2000,
        step: 25,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — exterior prep and two coats'),
      material('Exterior paint', 1, i.paint_cost),
    ],
  },
  // --- Carpenter (2) ---
  {
    id: 'carp-door',
    trade: 'carpenter',
    name: 'Hang a door',
    summary: 'Hang and fit an internal or external door.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 2,
        min: 1,
        max: 5,
        step: 0.25,
      },
      { key: 'doors', label: 'Number of doors', unit: 'each', default_value: 1, min: 1, max: 10 },
      {
        key: 'hardware',
        label: 'Hinges and hardware each',
        unit: 'each',
        default_value: 40,
        min: 0,
        max: 300,
        step: 5,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — hang and fit door(s)'),
      material('Hinges and hardware', i.doors, i.hardware),
    ],
  },
  {
    id: 'carp-deck',
    trade: 'carpenter',
    name: 'Build a deck',
    summary: 'Timber deck construction, priced per square metre.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 40,
        min: 8,
        max: 120,
        step: 1,
      },
      {
        key: 'sqm',
        label: 'Deck size (square metres)',
        unit: 'square metre',
        default_value: 20,
        min: 1,
        max: 200,
      },
      {
        key: 'sqm_cost',
        label: 'Timber and fixings per square metre',
        unit: 'square metre',
        default_value: 95,
        min: 30,
        max: 400,
        step: 5,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — deck construction'),
      material('Timber and fixings', i.sqm, i.sqm_cost, 'square metre'),
    ],
  },
  // --- Landscaper (3) ---
  {
    id: 'land-lawn',
    trade: 'landscaper',
    name: 'Lawn care',
    summary: 'Mow, edge and tidy the lawn.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 2,
        min: 0.5,
        max: 8,
        step: 0.25,
      },
      {
        key: 'green_waste',
        label: 'Green waste removal',
        unit: 'each',
        default_value: 0,
        min: 0,
        max: 400,
        step: 10,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — mow, edge and tidy'),
      ...(i.green_waste > 0 ? [extra('Green waste removal', 1, i.green_waste)] : []),
    ],
  },
  {
    id: 'land-bed',
    trade: 'landscaper',
    name: 'Garden bed build',
    summary: 'Build and plant a new garden bed.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 6,
        min: 2,
        max: 20,
        step: 0.5,
      },
      {
        key: 'materials',
        label: 'Soil, mulch and plants cost',
        unit: 'each',
        default_value: 320,
        min: 50,
        max: 2000,
        step: 10,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — build garden bed'),
      material('Soil, mulch and plants', 1, i.materials),
    ],
  },
  {
    id: 'land-pave',
    trade: 'landscaper',
    name: 'Paving',
    summary: 'Prepare the base and lay pavers.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 16,
        min: 4,
        max: 60,
        step: 1,
      },
      {
        key: 'sqm',
        label: 'Area (square metres)',
        unit: 'square metre',
        default_value: 15,
        min: 1,
        max: 200,
      },
      {
        key: 'sqm_cost',
        label: 'Pavers and sand per square metre',
        unit: 'square metre',
        default_value: 55,
        min: 20,
        max: 300,
        step: 5,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — prepare base and lay pavers'),
      material('Pavers and bedding sand', i.sqm, i.sqm_cost, 'square metre'),
    ],
  },
  // --- Cleaner (2) ---
  {
    id: 'clean-lease',
    trade: 'cleaner',
    name: 'End of lease clean',
    summary: 'Full end-of-lease clean to get the bond back.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 6,
        min: 2,
        max: 12,
        step: 0.5,
      },
      {
        key: 'supplies',
        label: 'Supplies and equipment',
        unit: 'each',
        default_value: 40,
        min: 0,
        max: 200,
        step: 5,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — full end of lease clean'),
      material('Supplies and equipment', 1, i.supplies),
    ],
  },
  {
    id: 'clean-regular',
    trade: 'cleaner',
    name: 'Regular clean',
    summary: 'Weekly or fortnightly house clean.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours per visit',
        unit: 'hour',
        default_value: 3,
        min: 1,
        max: 8,
        step: 0.5,
      },
      { key: 'visits', label: 'Number of visits', unit: 'each', default_value: 1, min: 1, max: 12 },
    ],
    build: (i, r) => [
      hourly(
        i.hours * i.visits,
        r,
        `Labour — regular clean (${i.visits} visit${i.visits === 1 ? '' : 's'})`
      ),
    ],
  },
  // --- Handyman (2) ---
  {
    id: 'handy-jobs',
    trade: 'handyman',
    name: 'Handyman jobs (half day)',
    summary: 'A run of small odd jobs in one visit.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 4,
        min: 1,
        max: 8,
        step: 0.5,
      },
      {
        key: 'materials',
        label: 'Small materials allowance',
        unit: 'each',
        default_value: 60,
        min: 0,
        max: 500,
        step: 10,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — general handyman tasks'),
      material('Small materials allowance', 1, i.materials),
    ],
  },
  {
    id: 'handy-tv',
    trade: 'handyman',
    name: 'Mount a TV',
    summary: 'Wall-mount a TV and tidy the cables.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 1.5,
        min: 0.5,
        max: 4,
        step: 0.25,
      },
      {
        key: 'bracket',
        label: 'Bracket cost',
        unit: 'each',
        default_value: 60,
        min: 0,
        max: 400,
        step: 5,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — mount TV and tidy cables'),
      material('TV bracket', 1, i.bracket),
    ],
  },
  // --- Tiler (2) ---
  {
    id: 'tile-bathroom',
    trade: 'tiler',
    name: 'Tile a bathroom floor',
    summary: 'Tile a bathroom floor, ready for waterproofing.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 12,
        min: 4,
        max: 40,
        step: 1,
      },
      {
        key: 'sqm',
        label: 'Area (square metres)',
        unit: 'square metre',
        default_value: 8,
        min: 1,
        max: 60,
      },
      {
        key: 'sqm_cost',
        label: 'Tiles, adhesive and grout per square metre',
        unit: 'square metre',
        default_value: 70,
        min: 20,
        max: 400,
        step: 5,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — floor tiling'),
      material('Tiles, adhesive and grout', i.sqm, i.sqm_cost, 'square metre'),
    ],
  },
  {
    id: 'tile-splashback',
    trade: 'tiler',
    name: 'Kitchen splashback',
    summary: 'Tile a kitchen splashback.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 5,
        min: 2,
        max: 16,
        step: 0.5,
      },
      {
        key: 'sqm',
        label: 'Area (square metres)',
        unit: 'square metre',
        default_value: 3,
        min: 0.5,
        max: 20,
        step: 0.5,
      },
      {
        key: 'sqm_cost',
        label: 'Tiles and adhesive per square metre',
        unit: 'square metre',
        default_value: 85,
        min: 20,
        max: 500,
        step: 5,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — splashback tiling'),
      material('Tiles and adhesive', i.sqm, i.sqm_cost, 'square metre'),
    ],
  },
  // --- Roofer (2) ---
  {
    id: 'roof-repair',
    trade: 'roofer',
    name: 'Roof repair',
    summary: 'Replace broken tiles and fix leaks.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 4,
        min: 1,
        max: 12,
        step: 0.5,
      },
      {
        key: 'materials',
        label: 'Tiles and sealant cost',
        unit: 'each',
        default_value: 180,
        min: 0,
        max: 1200,
        step: 10,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — replace tiles / fix leaks'),
      material('Tiles and sealant', 1, i.materials),
    ],
  },
  {
    id: 'roof-gutter',
    trade: 'roofer',
    name: 'Gutter cleaning',
    summary: 'Clear gutters and downpipes.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 3,
        min: 1,
        max: 8,
        step: 0.5,
      },
      {
        key: 'metres',
        label: 'Gutter length (metres)',
        unit: 'metre',
        default_value: 0,
        min: 0,
        max: 200,
      },
      {
        key: 'guard_cost',
        label: 'Gutter guard per metre (if adding)',
        unit: 'metre',
        default_value: 30,
        min: 0,
        max: 120,
        step: 5,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — clear gutters and downpipes'),
      ...(i.metres > 0 ? [material('Gutter guard', i.metres, i.guard_cost, 'metre')] : []),
    ],
  },
  // --- Fencer (2) ---
  {
    id: 'fence-panel',
    trade: 'fencer',
    name: 'Colorbond fence panel',
    summary: 'Remove an old panel and install a new one.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 5,
        min: 2,
        max: 12,
        step: 0.5,
      },
      {
        key: 'metres',
        label: 'Fence length (metres)',
        unit: 'metre',
        default_value: 10,
        min: 1,
        max: 100,
      },
      {
        key: 'metre_cost',
        label: 'Panel and posts per metre',
        unit: 'metre',
        default_value: 90,
        min: 30,
        max: 350,
        step: 5,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — remove old panel, install new'),
      material('Colorbond panel and posts', i.metres, i.metre_cost, 'metre'),
    ],
  },
  {
    id: 'fence-timber',
    trade: 'fencer',
    name: 'Timber paling fence',
    summary: 'Build or replace a timber paling fence.',
    inputs: [
      {
        key: 'hours',
        label: 'Hours on site',
        unit: 'hour',
        default_value: 20,
        min: 6,
        max: 60,
        step: 1,
      },
      {
        key: 'metres',
        label: 'Fence length (metres)',
        unit: 'metre',
        default_value: 20,
        min: 1,
        max: 150,
      },
      {
        key: 'metre_cost',
        label: 'Palings, posts and rails per metre',
        unit: 'metre',
        default_value: 75,
        min: 25,
        max: 300,
        step: 5,
      },
    ],
    build: (i, r) => [
      hourly(i.hours, r, 'Labour — build timber paling fence'),
      material('Palings, posts and rails', i.metres, i.metre_cost, 'metre'),
    ],
  },
];

// ---------------------------------------------------------------------------
// Maths: labour = hours x hourly rate; call-out fee; materials x (1 + markup);
// subtotal; discount; GST if registered; total. Rounded to cents, consistently.
// ---------------------------------------------------------------------------

export function toNum(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''));
  return Number.isFinite(n) ? n : fallback;
}

/** Round half away from zero to cents — consistent everywhere. */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function money(n: number): string {
  return `$${round2(n).toFixed(2)}`;
}

export type QuoteTotals = {
  labour: number;
  materials: number;
  other: number;
  callOutFee: number;
  lineDiscounts: number;
  quoteDiscount: number;
  minimumApplied: boolean;
  subtotal: number;
  gstPercent: number;
  gstAmount: number;
  total: number;
};

export type QuoteDiscount = { type: 'amount' | 'percent'; value: number } | null;

/**
 * The one calculation used everywhere:
 * 1. per line: qty x unit price, + markup on materials if flagged, − line discount
 * 2. + call-out fee
 * 3. − quote-level discount (amount, or percent of the running subtotal)
 * 4. topped up to the minimum charge if needed
 * 5. + GST on top if registered
 */
export function computeTotals(
  items: PricingLine[],
  settings: RateSettings | null | undefined,
  quoteDiscount?: QuoteDiscount
): QuoteTotals {
  const callOutFee = round2(toNum(settings?.call_out_fee));
  const markupPct = toNum(settings?.materials_markup_percent, 0);
  const gstPct = settings?.gst_registered ? toNum(settings?.gst_percent, 10) : 0;
  const minCharge = round2(toNum(settings?.minimum_charge));

  let labour = 0;
  let materials = 0;
  let other = 0;
  let lineDiscounts = 0;

  for (const item of items ?? []) {
    const qty = toNum(item.quantity);
    const price = toNum(item.unit_price);
    let amount = qty * price;
    if (item.apply_markup) amount = amount * (1 + markupPct / 100);
    const disc = toNum(item.discount);
    amount -= disc;
    lineDiscounts += disc;
    if (item.kind === 'labour') labour += amount;
    else if (item.kind === 'material') materials += amount;
    else other += amount;
  }

  let subtotal = round2(labour + materials + other + callOutFee);

  // Quote-level discount (amount or percent), applied before the minimum charge.
  let quoteDiscountAmount = 0;
  if (quoteDiscount && quoteDiscount.value > 0) {
    quoteDiscountAmount =
      quoteDiscount.type === 'percent'
        ? round2((subtotal * toNum(quoteDiscount.value)) / 100)
        : round2(toNum(quoteDiscount.value));
    quoteDiscountAmount = Math.min(quoteDiscountAmount, subtotal);
    subtotal = round2(subtotal - quoteDiscountAmount);
  }

  const minimumApplied = minCharge > 0 && subtotal < minCharge;
  if (minimumApplied) subtotal = minCharge;

  const gstAmount = round2((subtotal * gstPct) / 100);
  return {
    labour: round2(labour),
    materials: round2(materials),
    other: round2(other),
    callOutFee,
    lineDiscounts: round2(lineDiscounts),
    quoteDiscount: quoteDiscountAmount,
    minimumApplied,
    subtotal,
    gstPercent: gstPct,
    gstAmount,
    total: round2(subtotal + gstAmount),
  };
}

/** Default validity: 30 days from today, as an ISO date string (no Date in render paths). */
export function defaultValidUntil(): string {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
}

/** Ready-to-paste share message the tradie sends from their own email or text app. */
export function shareMessage(opts: {
  businessName: string;
  customerName?: string | null;
  jobTitle?: string | null;
  total: number;
  url: string;
}): string {
  return [
    `Hi ${opts.customerName || 'there'},`,
    '',
    `Here is your quote from ${opts.businessName}${opts.jobTitle ? ` for ${opts.jobTitle}` : ''}:`,
    opts.url,
    '',
    `Total: ${money(opts.total)} (incl. GST if applicable)`,
    ESTIMATE_ONLY_LINE,
    '',
    `— ${opts.businessName}`,
  ].join('\n');
}
