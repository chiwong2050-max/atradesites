import { describe, it, expect } from 'vitest';
import {
  computeTotals,
  round2,
  money,
  toNum,
  JOB_TEMPLATES,
  TRADES,
  ESTIMATE_ONLY_LINE,
  shareMessage,
  defaultValidUntil,
  type RateSettings,
} from '@/lib/pricing';

const baseRates: RateSettings = {
  hourly_rate: 80,
  call_out_fee: 50,
  minimum_charge: 0,
  materials_markup_percent: 15,
  gst_registered: false,
  gst_percent: 10,
};

describe('rounding helpers', () => {
  it('rounds half away from zero to cents', () => {
    expect(round2(1.005)).toBe(1.01);
    expect(round2(2.675)).toBe(2.68);
    expect(round2(10.999)).toBe(11);
    expect(round2(-1.005)).toBe(-1.01);
  });

  it('formats money with two decimals', () => {
    expect(money(1234.5)).toBe('$1234.50');
    expect(money(0)).toBe('$0.00');
  });

  it('parses numbers safely', () => {
    expect(toNum('12.5', 0)).toBe(12.5);
    expect(toNum('abc', 7)).toBe(7);
    expect(toNum(null, 3)).toBe(3);
    expect(toNum(undefined, 3)).toBe(3);
  });
});

describe('computeTotals', () => {
  it('computes labour = hours x hourly rate and adds call-out fee', () => {
    const totals = computeTotals(
      [{ description: 'Labour', kind: 'labour', unit: 'hour', quantity: 2, unit_price: 80 }],
      baseRates
    );
    expect(totals.labour).toBe(160);
    expect(totals.callOutFee).toBe(50);
    expect(totals.subtotal).toBe(210);
    expect(totals.gstAmount).toBe(0);
    expect(totals.total).toBe(210);
  });

  it('applies materials markup', () => {
    const totals = computeTotals(
      [
        {
          description: 'Tap',
          kind: 'material',
          unit: 'each',
          quantity: 1,
          unit_price: 100,
          apply_markup: true,
        },
      ],
      baseRates
    );
    expect(totals.materials).toBe(115); // 100 x 1.15
    expect(totals.subtotal).toBe(165); // 115 + 50 call-out
  });

  it('does not apply markup when not flagged', () => {
    const totals = computeTotals(
      [{ description: 'Tap', kind: 'material', unit: 'each', quantity: 1, unit_price: 100 }],
      baseRates
    );
    expect(totals.materials).toBe(100);
  });

  it('applies GST only when registered', () => {
    const items = [
      { description: 'Labour', kind: 'labour', unit: 'hour', quantity: 1, unit_price: 100 },
    ];
    const noGst = computeTotals(items, { ...baseRates, gst_registered: false });
    expect(noGst.gstPercent).toBe(0);
    expect(noGst.total).toBe(150);

    const withGst = computeTotals(items, { ...baseRates, gst_registered: true, gst_percent: 10 });
    expect(withGst.gstPercent).toBe(10);
    expect(withGst.gstAmount).toBe(15);
    expect(withGst.total).toBe(165);
  });

  it('applies a line discount', () => {
    const totals = computeTotals(
      [
        { description: 'Labour', kind: 'labour', unit: 'hour', quantity: 2, unit_price: 80 },
        {
          description: 'Materials',
          kind: 'material',
          unit: 'each',
          quantity: 1,
          unit_price: 100,
          discount: 25,
        },
      ],
      { ...baseRates, call_out_fee: 0 }
    );
    expect(totals.lineDiscounts).toBe(25);
    expect(totals.subtotal).toBe(255); // 160 + 100 - 25
  });

  it('applies an amount quote discount before GST', () => {
    const totals = computeTotals(
      [{ description: 'Labour', kind: 'labour', unit: 'hour', quantity: 2, unit_price: 80 }],
      { ...baseRates, call_out_fee: 0, gst_registered: true, gst_percent: 10 },
      { type: 'amount', value: 60 }
    );
    expect(totals.quoteDiscount).toBe(60);
    expect(totals.subtotal).toBe(100);
    expect(totals.gstAmount).toBe(10);
    expect(totals.total).toBe(110);
  });

  it('applies a percent quote discount', () => {
    const totals = computeTotals(
      [{ description: 'Labour', kind: 'labour', unit: 'hour', quantity: 2, unit_price: 80 }],
      { ...baseRates, call_out_fee: 0 },
      { type: 'percent', value: 10 }
    );
    expect(totals.quoteDiscount).toBe(16);
    expect(totals.subtotal).toBe(144);
    expect(totals.total).toBe(144);
  });

  it('never discounts below zero', () => {
    const totals = computeTotals(
      [{ description: 'Labour', kind: 'labour', unit: 'hour', quantity: 1, unit_price: 50 }],
      { ...baseRates, call_out_fee: 0 },
      { type: 'amount', value: 500 }
    );
    expect(totals.quoteDiscount).toBe(50);
    expect(totals.subtotal).toBe(0);
    expect(totals.total).toBe(0);
  });

  it('tops up to the minimum charge', () => {
    const totals = computeTotals(
      [{ description: 'Labour', kind: 'labour', unit: 'hour', quantity: 0.5, unit_price: 80 }],
      { ...baseRates, call_out_fee: 0, minimum_charge: 120 }
    );
    expect(totals.minimumApplied).toBe(true);
    expect(totals.subtotal).toBe(120);
    expect(totals.total).toBe(120);
  });

  it('does not apply the minimum when subtotal is already higher', () => {
    const totals = computeTotals(
      [{ description: 'Labour', kind: 'labour', unit: 'hour', quantity: 3, unit_price: 80 }],
      { ...baseRates, call_out_fee: 0, minimum_charge: 120 }
    );
    expect(totals.minimumApplied).toBe(false);
    expect(totals.subtotal).toBe(240);
  });

  it('handles string numerics from the database', () => {
    const totals = computeTotals(
      [{ description: 'Labour', kind: 'labour', unit: 'hour', quantity: 2, unit_price: '80.00' }],
      {
        call_out_fee: '50.00',
        materials_markup_percent: '15.00',
        gst_registered: true,
        gst_percent: '10.00',
      }
    );
    expect(totals.subtotal).toBe(210);
    expect(totals.gstAmount).toBe(21);
    expect(totals.total).toBe(231);
  });

  it('rounds the total to cents consistently', () => {
    const totals = computeTotals(
      [{ description: 'Labour', kind: 'labour', unit: 'hour', quantity: 1.3, unit_price: 73.33 }],
      { ...baseRates, call_out_fee: 0, gst_registered: true, gst_percent: 10 }
    );
    // 1.3 x 73.33 = 95.329 -> 95.33; GST 9.533 -> 9.53; total 104.86
    expect(totals.subtotal).toBe(95.33);
    expect(totals.gstAmount).toBe(9.53);
    expect(totals.total).toBe(104.86);
  });
});

describe('job templates', () => {
  it('has at least 24 templates across all 10 trades', () => {
    expect(JOB_TEMPLATES.length).toBeGreaterThanOrEqual(24);
    expect(TRADES.length).toBe(10);
    for (const trade of TRADES) {
      const count = JOB_TEMPLATES.filter((t) => t.trade === trade.id).length;
      expect(count, `trade ${trade.id} has templates`).toBeGreaterThan(0);
    }
  });

  it('every template has inputs and a build function', () => {
    for (const template of JOB_TEMPLATES) {
      expect(template.inputs.length).toBeGreaterThan(0);
      expect(typeof template.build).toBe('function');
      expect(template.name.length).toBeGreaterThan(0);
      expect(template.summary.length).toBeGreaterThan(0);
    }
  });

  it('template defaults produce valid totals for every template', () => {
    for (const template of JOB_TEMPLATES) {
      const defaults: Record<string, number> = {};
      for (const input of template.inputs) defaults[input.key] = input.default_value;
      const lines = template.build(defaults, baseRates);
      expect(lines.length).toBeGreaterThan(0);
      const totals = computeTotals(lines, baseRates);
      expect(totals.total).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(totals.total)).toBe(true);
    }
  });

  it('labour lines use the tradie hourly rate, not a fixed price', () => {
    const template = JOB_TEMPLATES.find((t) => t.id === 'plumb-tap')!;
    const defaults: Record<string, number> = { hours: 2, taps: 1, tap_cost: 60 };
    const lines = template.build(defaults, { ...baseRates, hourly_rate: 120 });
    const labour = lines.find((l) => l.kind === 'labour');
    expect(labour?.unit_price).toBe(120);
    expect(labour?.quantity).toBe(2);
  });

  it('optional extras are omitted when zero', () => {
    const template = JOB_TEMPLATES.find((t) => t.id === 'elec-board')!;
    const without = template.build({ hours: 2, rcbo: 0, rcbo_cost: 180 }, baseRates);
    expect(without.some((l) => l.description.includes('Safety switch'))).toBe(false);
    const withExtra = template.build({ hours: 2, rcbo: 2, rcbo_cost: 180 }, baseRates);
    expect(withExtra.some((l) => l.description.includes('Safety switch'))).toBe(true);
  });
});

describe('share message and validity', () => {
  it('builds a paste-ready message with the estimate-only line', () => {
    const msg = shareMessage({
      businessName: 'Smith Plumbing',
      customerName: 'Jane',
      jobTitle: 'Tap swap',
      total: 231,
      url: 'https://x.app/q/abc123',
    });
    expect(msg).toContain('Hi Jane');
    expect(msg).toContain('https://x.app/q/abc123');
    expect(msg).toContain('$231.00');
    expect(msg).toContain(ESTIMATE_ONLY_LINE);
  });

  it('default validity is 30 days ahead as an ISO date', () => {
    const iso = defaultValidUntil();
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const d = new Date();
    d.setDate(d.getDate() + 30);
    expect(iso).toBe(d.toISOString().slice(0, 10));
  });

  it('estimate-only line is always the same wording', () => {
    expect(ESTIMATE_ONLY_LINE).toBe('Estimate only. Final price may change after inspection.');
  });
});
