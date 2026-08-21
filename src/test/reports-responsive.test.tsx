import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ReportPreviewDialog } from '@/components/reports/ReportPreviewDialog';
import { KPI_CARDS } from '@/lib/reportColumns';
import type { Transaction } from '@/types';

const transactions: Transaction[] = [
  {
    id: '1',
    type: 'income',
    amount: 1200,
    category: 'salary',
    description: 'Monthly salary',
    date: new Date('2026-07-05').toISOString(),
    creditFrom: 'Employer',
  } as Transaction,
  {
    id: '2',
    type: 'expense',
    amount: 300,
    category: 'food',
    description: 'Groceries',
    date: new Date('2026-07-08').toISOString(),
    debitTo: 'Supermarket',
  } as Transaction,
];

const baseProps = {
  open: true,
  onClose: () => {},
  user: { name: 'Test User', email: 'test@example.com' },
  currency: { code: 'INR', symbol: '₹' },
  dateRange: { from: new Date('2026-07-01'), to: new Date('2026-07-31') },
  summary: { income: 1200, expenses: 300, balance: 900 },
  transactions,
  csvDelimiter: ',' as const,
  csvBom: true,
  onCsvOptionsChange: vi.fn(),
  onExportPdf: vi.fn(),
  onExportExcel: vi.fn(),
  onExportCsv: vi.fn(),
  onExportJson: vi.fn(),
};

describe('Reports preview responsiveness', () => {
  it('renders a mobile stacked ledger and a desktop-only table (no horizontal scroll)', () => {
    render(<ReportPreviewDialog {...baseProps} />);
    const container = document.body;

    // Mobile stack visible below sm, table hidden below sm
    expect(container.querySelector('.sm\\:hidden')).toBeTruthy();
    const table = container.querySelector('table');
    expect(table?.closest('div')?.className).toContain('hidden');
    expect(table?.closest('div')?.className).toContain('sm:block');

    // No element opts into horizontal scrolling inside the preview
    expect(container.querySelector('.overflow-x-auto')).toBeNull();
    expect(container.querySelector('.overflow-x-scroll')).toBeNull();
  });

  it('KPI headers use the shared labels so preview and Excel Summary match', () => {
    render(<ReportPreviewDialog {...baseProps} />);
    for (const card of KPI_CARDS) {
      expect(screen.getAllByText(card.label).length).toBeGreaterThan(0);
    }
  });

  it('PDF ledger amounts omit the currency prefix and move it to the header', () => {
    render(<ReportPreviewDialog {...baseProps} />);
    expect(screen.getAllByText('Credit (INR)').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Debit (INR)').length).toBeGreaterThan(0);
    // Ledger cells show plain amounts (the currency lives in the header)
    const cells = Array.from(document.body.querySelectorAll('td')).map((c) => c.textContent);
    expect(cells).toContain('1,200.00');
    expect(cells.some((c) => c?.includes('INR'))).toBe(false);
  });
});

describe('KPI card labels are range-independent', () => {
  it('exports the same three labels regardless of date preset', () => {
    expect(KPI_CARDS.map((c) => c.label)).toEqual([
      'Total Income',
      'Total Expenses',
      'Net Balance',
    ]);
  });
});
