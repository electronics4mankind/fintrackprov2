import { format } from 'date-fns';
import { Transaction } from '@/types';
import { getCategoryLabel } from '@/lib/categoryResolver';
import { formatSafeAmount, formatPeriod } from '@/lib/currencyFormat';
import { LEDGER_COLUMNS_CSV, CREDIT_LINE } from '@/lib/reportColumns';
import type { CsvDelimiter } from '@/lib/reportPrefs';

export interface CsvBuildParams {
  user: { name?: string | null; email?: string | null };
  currency: { code: string; symbol: string };
  dateRange: { from: Date; to: Date };
  summary: { income: number; expenses: number; balance: number };
  transactions: Transaction[];
  delimiter: CsvDelimiter;
  bom: boolean;
}

const escapeCell = (v: unknown, delimiter: string) => {
  const s = String(v ?? '');
  // Always quote to keep column count stable regardless of delimiter.
  return `"${s.replace(/"/g, '""')}"`;
};

export function buildReportCsv({
  user,
  currency,
  dateRange,
  summary,
  transactions,
  delimiter,
  bom,
}: CsvBuildParams): string {
  const D = delimiter;
  const fmt = (n: number) => formatSafeAmount(n, currency.symbol, currency.code);

  const infoLines = [
    ['Account Holder', user.name || 'N/A'],
    ['Email', user.email || 'N/A'],
    ['Period', formatPeriod(dateRange.from, dateRange.to)],
    ['Currency', `- ${currency.code}`],
    ['Generated', format(new Date(), 'dd MMM yyyy, HH:mm')],
  ].map((r) => r.map((c) => escapeCell(c, D)).join(D));

  const headers = LEDGER_COLUMNS_CSV.map((c) => escapeCell(c.header, D)).join(D);

  const sorted = [...transactions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  let running = 0;
  const rows = sorted.map((t) => {
    const credit = t.type === 'income' ? t.amount : 0;
    const debit = t.type === 'expense' ? t.amount : 0;
    running += credit - debit;
    const cells = [
      format(new Date(t.date), 'yyyy-MM-dd HH:mm'),
      t.type === 'income' ? 'Credit' : 'Debit',
      getCategoryLabel(t.category),
      t.description,
      credit > 0 ? fmt(credit) : '',
      debit > 0 ? fmt(debit) : '',
      fmt(running),
      (t.type === 'income' ? t.creditFrom : t.debitTo) || '',
      t.remarks || '',
    ];
    return cells.map((c) => escapeCell(c, D)).join(D);
  });

  const summaryLines = [
    ['', ''],
    ['Total Income', fmt(summary.income)],
    ['Total Expenses', fmt(summary.expenses)],
    ['Net Balance', fmt(summary.balance)],
    ['', ''],
    [CREDIT_LINE, ''],
  ].map((r) => r.map((c) => escapeCell(c, D)).join(D));

  const body = [...infoLines, '', headers, ...rows, ...summaryLines].join('\n');
  return bom ? '\uFEFF' + body : body;
}

export function buildReportJson(params: Omit<CsvBuildParams, 'delimiter' | 'bom'>): string {
  const { user, currency, dateRange, summary, transactions } = params;
  const sorted = [...transactions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );
  let running = 0;
  const txData = sorted.map((t) => {
    const credit = t.type === 'income' ? t.amount : 0;
    const debit = t.type === 'expense' ? t.amount : 0;
    running += credit - debit;
    return {
      ...t,
      categoryLabel: getCategoryLabel(t.category),
      credit,
      debit,
      balance: running,
      amountFormatted: formatSafeAmount(t.amount, currency.symbol, currency.code),
      creditFormatted: credit > 0 ? formatSafeAmount(credit, currency.symbol, currency.code) : null,
      debitFormatted: debit > 0 ? formatSafeAmount(debit, currency.symbol, currency.code) : null,
      balanceFormatted: formatSafeAmount(running, currency.symbol, currency.code),
    };
  });
  return JSON.stringify(
    {
      report: {
        generatedAt: new Date().toISOString(),
        accountHolder: user.name || null,
        email: user.email || null,
        currency: { code: currency.code, symbol: currency.symbol, label: `- ${currency.code}` },
        period: {
          from: dateRange.from.toISOString(),
          to: dateRange.to.toISOString(),
          label: formatPeriod(dateRange.from, dateRange.to),
        },
        summary: {
          totalIncome: summary.income,
          totalExpenses: summary.expenses,
          netBalance: summary.balance,
          totalIncomeFormatted: formatSafeAmount(summary.income, currency.symbol, currency.code),
          totalExpensesFormatted: formatSafeAmount(summary.expenses, currency.symbol, currency.code),
          netBalanceFormatted: formatSafeAmount(summary.balance, currency.symbol, currency.code),
        },
        credit: CREDIT_LINE,
      },
      transactions: txData,
    },
    null,
    2,
  );
}
