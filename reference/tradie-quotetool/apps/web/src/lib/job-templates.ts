// Job templates per trade — plain data, no AI. Used by the quick estimate and quote builder.
export type JobTemplate = {
  id: string;
  trade: string;
  name: string;
  lines: {
    description: string;
    kind: 'labour' | 'material' | 'fee' | 'other';
    unit: string;
    quantity: number;
    unit_price: number;
    apply_markup?: boolean;
  }[];
};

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
];

export const JOB_TEMPLATES: JobTemplate[] = [
  {
    id: 'plumb-tap',
    trade: 'plumber',
    name: 'Replace a tap',
    lines: [
      {
        description: 'Labour — replace tap washer / mixer',
        kind: 'labour',
        unit: 'hour',
        quantity: 1,
        unit_price: 110,
      },
      {
        description: 'Tap or mixer (customer choice)',
        kind: 'material',
        unit: 'each',
        quantity: 1,
        unit_price: 60,
        apply_markup: true,
      },
    ],
  },
  {
    id: 'plumb-drain',
    trade: 'plumber',
    name: 'Unblock a drain',
    lines: [
      {
        description: 'Labour — drain machine and clear blockage',
        kind: 'labour',
        unit: 'hour',
        quantity: 1.5,
        unit_price: 130,
      },
      {
        description: 'Call-out included in labour',
        kind: 'fee',
        unit: 'each',
        quantity: 0,
        unit_price: 0,
      },
    ],
  },
  {
    id: 'plumb-hws',
    trade: 'plumber',
    name: 'Hot water service swap',
    lines: [
      {
        description: 'Labour — remove old unit and install new',
        kind: 'labour',
        unit: 'hour',
        quantity: 4,
        unit_price: 120,
      },
      {
        description: 'Hot water unit (supply)',
        kind: 'material',
        unit: 'each',
        quantity: 1,
        unit_price: 1200,
        apply_markup: true,
      },
      {
        description: 'Valves and fittings',
        kind: 'material',
        unit: 'each',
        quantity: 1,
        unit_price: 150,
        apply_markup: true,
      },
    ],
  },
  {
    id: 'elec-pp',
    trade: 'electrician',
    name: 'Add a power point',
    lines: [
      {
        description: 'Labour — install single power point',
        kind: 'labour',
        unit: 'hour',
        quantity: 1.5,
        unit_price: 120,
      },
      {
        description: 'Power point outlet',
        kind: 'material',
        unit: 'each',
        quantity: 1,
        unit_price: 35,
        apply_markup: true,
      },
    ],
  },
  {
    id: 'elec-light',
    trade: 'electrician',
    name: 'Install a light fitting',
    lines: [
      {
        description: 'Labour — install light fitting',
        kind: 'labour',
        unit: 'hour',
        quantity: 1.5,
        unit_price: 120,
      },
      {
        description: 'Light fitting (supply)',
        kind: 'material',
        unit: 'each',
        quantity: 1,
        unit_price: 80,
        apply_markup: true,
      },
    ],
  },
  {
    id: 'elec-board',
    trade: 'electrician',
    name: 'Switchboard check',
    lines: [
      {
        description: 'Labour — switchboard inspection and safety check',
        kind: 'labour',
        unit: 'hour',
        quantity: 2,
        unit_price: 130,
      },
    ],
  },
  {
    id: 'paint-room',
    trade: 'painter',
    name: 'Paint a room',
    lines: [
      {
        description: 'Labour — prep, cut in and two coats',
        kind: 'labour',
        unit: 'hour',
        quantity: 8,
        unit_price: 65,
      },
      {
        description: 'Paint (walls and ceiling)',
        kind: 'material',
        unit: 'each',
        quantity: 1,
        unit_price: 180,
        apply_markup: true,
      },
    ],
  },
  {
    id: 'paint-ext',
    trade: 'painter',
    name: 'Paint exterior',
    lines: [
      {
        description: 'Labour — exterior walls, prep and two coats',
        kind: 'labour',
        unit: 'hour',
        quantity: 24,
        unit_price: 65,
      },
      {
        description: 'Exterior paint',
        kind: 'material',
        unit: 'each',
        quantity: 1,
        unit_price: 450,
        apply_markup: true,
      },
    ],
  },
  {
    id: 'carp-door',
    trade: 'carpenter',
    name: 'Hang a door',
    lines: [
      {
        description: 'Labour — hang and fit door',
        kind: 'labour',
        unit: 'hour',
        quantity: 2,
        unit_price: 85,
      },
      {
        description: 'Hinges and hardware',
        kind: 'material',
        unit: 'each',
        quantity: 1,
        unit_price: 40,
        apply_markup: true,
      },
    ],
  },
  {
    id: 'carp-deck',
    trade: 'carpenter',
    name: 'Build a deck',
    lines: [
      {
        description: 'Labour — deck construction',
        kind: 'labour',
        unit: 'hour',
        quantity: 40,
        unit_price: 85,
      },
      {
        description: 'Timber and fixings (per square metre)',
        kind: 'material',
        unit: 'square metre',
        quantity: 20,
        unit_price: 95,
        apply_markup: true,
      },
    ],
  },
  {
    id: 'land-lawn',
    trade: 'landscaper',
    name: 'Lawn care',
    lines: [
      {
        description: 'Labour — mow, edge and tidy',
        kind: 'labour',
        unit: 'hour',
        quantity: 2,
        unit_price: 60,
      },
    ],
  },
  {
    id: 'land-bed',
    trade: 'landscaper',
    name: 'Garden bed build',
    lines: [
      {
        description: 'Labour — build garden bed',
        kind: 'labour',
        unit: 'hour',
        quantity: 6,
        unit_price: 65,
      },
      {
        description: 'Soil, mulch and plants',
        kind: 'material',
        unit: 'each',
        quantity: 1,
        unit_price: 320,
        apply_markup: true,
      },
    ],
  },
  {
    id: 'land-pave',
    trade: 'landscaper',
    name: 'Paving',
    lines: [
      {
        description: 'Labour — prepare base and lay pavers',
        kind: 'labour',
        unit: 'hour',
        quantity: 16,
        unit_price: 70,
      },
      {
        description: 'Pavers and bedding sand (per square metre)',
        kind: 'material',
        unit: 'square metre',
        quantity: 15,
        unit_price: 55,
        apply_markup: true,
      },
    ],
  },
  {
    id: 'clean-lease',
    trade: 'cleaner',
    name: 'End of lease clean',
    lines: [
      {
        description: 'Labour — full end of lease clean',
        kind: 'labour',
        unit: 'hour',
        quantity: 6,
        unit_price: 55,
      },
      {
        description: 'Supplies and equipment',
        kind: 'material',
        unit: 'each',
        quantity: 1,
        unit_price: 40,
        apply_markup: true,
      },
    ],
  },
  {
    id: 'clean-regular',
    trade: 'cleaner',
    name: 'Regular clean',
    lines: [
      {
        description: 'Labour — regular house clean',
        kind: 'labour',
        unit: 'hour',
        quantity: 3,
        unit_price: 50,
      },
    ],
  },
  {
    id: 'handy-jobs',
    trade: 'handyman',
    name: 'Handyman jobs (half day)',
    lines: [
      {
        description: 'Labour — general handyman tasks',
        kind: 'labour',
        unit: 'hour',
        quantity: 4,
        unit_price: 80,
      },
      {
        description: 'Small materials allowance',
        kind: 'material',
        unit: 'each',
        quantity: 1,
        unit_price: 60,
        apply_markup: true,
      },
    ],
  },
  {
    id: 'tile-bathroom',
    trade: 'tiler',
    name: 'Tile a bathroom floor',
    lines: [
      {
        description: 'Labour — waterproof-ready tiling',
        kind: 'labour',
        unit: 'hour',
        quantity: 12,
        unit_price: 80,
      },
      {
        description: 'Tiles, adhesive and grout (per square metre)',
        kind: 'material',
        unit: 'square metre',
        quantity: 8,
        unit_price: 70,
        apply_markup: true,
      },
    ],
  },
  {
    id: 'roof-repair',
    trade: 'roofer',
    name: 'Roof repair',
    lines: [
      {
        description: 'Labour — replace tiles / fix leaks',
        kind: 'labour',
        unit: 'hour',
        quantity: 4,
        unit_price: 110,
      },
      {
        description: 'Tiles and sealant',
        kind: 'material',
        unit: 'each',
        quantity: 1,
        unit_price: 180,
        apply_markup: true,
      },
    ],
  },
  {
    id: 'fence-panel',
    trade: 'fencer',
    name: 'Colorbond fence panel',
    lines: [
      {
        description: 'Labour — remove old panel and install new',
        kind: 'labour',
        unit: 'hour',
        quantity: 5,
        unit_price: 80,
      },
      {
        description: 'Colorbond panel and posts (per metre)',
        kind: 'material',
        unit: 'metre',
        quantity: 10,
        unit_price: 90,
        apply_markup: true,
      },
    ],
  },
];
