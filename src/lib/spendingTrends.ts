// Pure helpers for the Spending Trends chart: aggregation + CSV export.
// Extracted from SpendingTrendsChart so it can be unit-tested independently
// and reused (e.g. by the CSV download button).

import {
  eachWeekOfInterval,
  eachMonthOfInterval,
  eachYearOfInterval,
  endOfWeek,
  endOfMonth,
  endOfYear,
  startOfWeek,
  startOfMonth,
  startOfYear,
  subWeeks,
  subMonths,
  subYears,
  format,
  isWithinInterval,
} from 'date-fns';
import type { Transaction } from '@/types';

export type TrendsViewMode = 'weekly' | 'monthly' | 'yearly';

export interface TrendsBucket {
  name: string;
  start: Date;
  end: Date;
  income: number;
  expense: number;
  net: number;
}

export interface AggregateOptions {
  now?: Date;
  /** Optional explicit start (inclusive). */
  start?: Date;
  /** Optional explicit end (inclusive). */
  end?: Date;
}

/**
 * Aggregate transactions into income/expense/net buckets for the given view.
 * Boundaries are computed in the runtime's local timezone (date-fns default),
 * so a transaction dated `2025-12-31T23:30:00` local will fall into 2025 even
 * if its UTC representation is in 2026.
 */
export function aggregateTrends(
  transactions: Transaction[],
  view: TrendsViewMode,
  opts: AggregateOptions = {},
): TrendsBucket[] {
  const now = opts.now ?? new Date();

  let buckets: { start: Date; end: Date; label: string }[];

  if (view === 'weekly') {
    const start = opts.start ?? subWeeks(now, 7);
    const end = opts.end ?? now;
    buckets = eachWeekOfInterval({ start: startOfWeek(start, { weekStartsOn: 1 }), end }, { weekStartsOn: 1 })
      .map((s) => ({
        start: s,
        end: endOfWeek(s, { weekStartsOn: 1 }),
        label: format(s, 'MMM d'),
      }));
  } else if (view === 'monthly') {
    const start = opts.start ?? subMonths(now, 5);
    const end = opts.end ?? now;
    buckets = eachMonthOfInterval({ start: startOfMonth(start), end }).map((s) => ({
      start: s,
      end: endOfMonth(s),
      label: format(s, 'MMM yyyy'),
    }));
  } else {
    const start = opts.start ?? subYears(now, 4);
    const end = opts.end ?? now;
    buckets = eachYearOfInterval({ start: startOfYear(start), end }).map((s) => ({
      start: s,
      end: endOfYear(s),
      label: format(s, 'yyyy'),
    }));
  }

  return buckets.map(({ start, end, label }) => {
    let income = 0;
    let expense = 0;
    for (const t of transactions) {
      const d = t.date instanceof Date ? t.date : new Date(t.date);
      if (!isWithinInterval(d, { start, end })) continue;
      if (t.type === 'income') income += t.amount;
      else if (t.type === 'expense') expense += t.amount;
    }
    return { name: label, start, end, income, expense, net: income - expense };
  });
}

/** Serialize trend buckets into CSV text suitable for download. */
export function trendsToCSV(buckets: TrendsBucket[]): string {
  const header = ['Period', 'Start', 'End', 'Income', 'Expense', 'Net'];
  const rows = buckets.map((b) => [
    b.name,
    b.start.toISOString(),
    b.end.toISOString(),
    b.income.toFixed(2),
    b.expense.toFixed(2),
    b.net.toFixed(2),
  ]);
  return [header, ...rows]
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\n');
}

/** Trigger a CSV download in the browser. */
export function downloadCSV(filename: string, csv: string) {
  if (typeof window === 'undefined') return;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
