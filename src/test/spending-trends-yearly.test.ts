import { describe, it, expect } from 'vitest';
import { aggregateTrends, trendsToCSV } from '@/lib/spendingTrends';
import type { Transaction } from '@/types';

const tx = (date: Date, amount: number, type: 'income' | 'expense'): Transaction =>
  ({
    id: `${date.toISOString()}-${type}`,
    type,
    amount,
    category: 'Other',
    description: 'test',
    date,
  } as unknown as Transaction);

describe('aggregateTrends (yearly)', () => {
  const now = new Date(2026, 5, 9); // June 9, 2026 local

  it('respects local-timezone year boundaries', () => {
    // 2025-12-31 at 23:30 LOCAL — must land in the 2025 bucket, never 2026.
    const lastSecondOf2025 = new Date(2025, 11, 31, 23, 30, 0);
    // 2026-01-01 at 00:30 LOCAL — must land in 2026 bucket.
    const firstHalfHour2026 = new Date(2026, 0, 1, 0, 30, 0);

    const buckets = aggregateTrends(
      [tx(lastSecondOf2025, 100, 'expense'), tx(firstHalfHour2026, 50, 'income')],
      'yearly',
      { now },
    );

    const byYear = Object.fromEntries(buckets.map((b) => [b.name, b]));
    expect(byYear['2025'].expense).toBe(100);
    expect(byYear['2025'].income).toBe(0);
    expect(byYear['2026'].income).toBe(50);
    expect(byYear['2026'].expense).toBe(0);
  });

  it('honors an explicit start/end range', () => {
    const buckets = aggregateTrends(
      [
        tx(new Date(2022, 5, 1), 10, 'income'),
        tx(new Date(2024, 5, 1), 20, 'income'),
        tx(new Date(2026, 0, 5), 30, 'income'),
      ],
      'yearly',
      { now, start: new Date(2024, 0, 1), end: new Date(2025, 11, 31) },
    );
    const years = buckets.map((b) => b.name);
    expect(years).toEqual(['2024', '2025']);
    expect(buckets[0].income).toBe(20);
    expect(buckets[1].income).toBe(0);
  });

  it('exports as CSV with a header row', () => {
    const buckets = aggregateTrends(
      [tx(new Date(2026, 0, 5), 30, 'income')],
      'yearly',
      { now, start: new Date(2026, 0, 1), end: new Date(2026, 11, 31) },
    );
    const csv = trendsToCSV(buckets);
    const lines = csv.split('\n');
    expect(lines[0]).toBe('"Period","Start","End","Income","Expense","Net"');
    expect(lines[1]).toContain('"2026"');
    expect(lines[1]).toContain('"30.00"');
  });
});
