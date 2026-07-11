import { describe, it, expect } from 'vitest';
import {
  formatSafeAmount,
  safeCurrencySymbol,
  formatPeriod,
} from '@/lib/currencyFormat';

describe('safeCurrencySymbol', () => {
  it('preserves WinAnsi-safe symbols', () => {
    expect(safeCurrencySymbol('$', 'USD')).toBe('$');
    expect(safeCurrencySymbol('€', 'EUR')).toBe('€');
    expect(safeCurrencySymbol('£', 'GBP')).toBe('£');
    expect(safeCurrencySymbol('¥', 'JPY')).toBe('¥');
  });

  it('falls back to ISO code for unsafe glyphs', () => {
    expect(safeCurrencySymbol('₹', 'INR')).toBe('INR ');
    expect(safeCurrencySymbol('₨', 'PKR')).toBe('PKR ');
    expect(safeCurrencySymbol('৳', 'BDT')).toBe('BDT ');
    expect(safeCurrencySymbol('₦', 'NGN')).toBe('NGN ');
    expect(safeCurrencySymbol('₩', 'KRW')).toBe('KRW ');
  });
});

describe('formatSafeAmount', () => {
  it('never produces the stray ¹ artifact for non-WinAnsi symbols', () => {
    const out = formatSafeAmount(1234.5, '₹', 'INR');
    expect(out).toBe('INR 1,234.50');
    expect(out).not.toMatch(/¹/);
  });

  it('never produces the CSV mojibake sequence â‚¹', () => {
    const cases = [
      formatSafeAmount(0, '₹', 'INR'),
      formatSafeAmount(999999, '৳', 'BDT'),
      formatSafeAmount(-42, '₦', 'NGN'),
    ];
    for (const c of cases) {
      expect(c).not.toMatch(/â‚¹/);
      expect(c).not.toMatch(/Â/);
    }
  });

  it('formats zero, negatives, and large values correctly', () => {
    expect(formatSafeAmount(0, '$', 'USD')).toBe('$0.00');
    expect(formatSafeAmount(-100.5, '$', 'USD')).toBe('-$100.50');
    expect(formatSafeAmount(1234567.89, '$', 'USD')).toBe('$12,34,567.89'); // en-IN grouping
  });

  it('renders identical output shape for INR/USD (only prefix differs)', () => {
    expect(formatSafeAmount(500, '$', 'USD')).toMatch(/^\$500\.00$/);
    expect(formatSafeAmount(500, '₹', 'INR')).toMatch(/^INR 500\.00$/);
  });
});

describe('formatPeriod', () => {
  it('formats a date range consistently', () => {
    const from = new Date('2026-07-01T00:00:00Z');
    const to = new Date('2026-07-31T00:00:00Z');
    const out = formatPeriod(from, to);
    expect(out).toMatch(/Jul 2026/);
    expect(out).toContain('—');
  });
});

describe('CSV BOM behaviour', () => {
  it('BOM prefix is a single U+FEFF character', () => {
    const BOM = '\uFEFF';
    const csv = BOM + 'Amount\n' + formatSafeAmount(100, '₹', 'INR');
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).not.toMatch(/â‚¹/);
  });
});
