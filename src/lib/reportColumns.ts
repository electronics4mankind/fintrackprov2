// Single source of truth for ledger column config — used by preview,
// CSV builder, PDF builder, and Excel builder. Prevents drift.

export interface LedgerColumn {
  key:
    | 'date'
    | 'type'
    | 'category'
    | 'description'
    | 'credit'
    | 'debit'
    | 'balance'
    | 'fromTo'
    | 'remarks';
  header: string;
  pdfWidth: number; // pt
  xlsxWidth: number; // Excel char units
  align: 'left' | 'right' | 'center';
}

export const LEDGER_COLUMNS: LedgerColumn[] = [
  { key: 'date',        header: 'Date',         pdfWidth: 58, xlsxWidth: 13, align: 'left'   },
  { key: 'type',        header: 'Type',         pdfWidth: 40, xlsxWidth: 10, align: 'center' },
  { key: 'category',    header: 'Category',     pdfWidth: 62, xlsxWidth: 18, align: 'left'   },
  { key: 'description', header: 'Description',  pdfWidth: 108, xlsxWidth: 34, align: 'left'  },
  { key: 'credit',      header: 'Credit',       pdfWidth: 58, xlsxWidth: 15, align: 'right'  },
  { key: 'debit',       header: 'Debit',        pdfWidth: 58, xlsxWidth: 15, align: 'right'  },
  { key: 'balance',     header: 'Balance',      pdfWidth: 62, xlsxWidth: 16, align: 'right'  },
  { key: 'fromTo',      header: 'From / To',    pdfWidth: 69, xlsxWidth: 18, align: 'left'   },
];

// CSV variant adds a "Remarks" column.
export const LEDGER_COLUMNS_CSV: LedgerColumn[] = [
  ...LEDGER_COLUMNS,
  { key: 'remarks', header: 'Remarks', pdfWidth: 0, xlsxWidth: 26, align: 'left' },
];

// KPI cards — shared by the preview cards, PDF cards and the Excel Summary tab
// so headers match exactly for every export range (day/month/year/custom).
export const KPI_CARDS = [
  { key: 'income', label: 'Total Income' },
  { key: 'expenses', label: 'Total Expenses' },
  { key: 'balance', label: 'Net Balance' },
] as const;

export type KpiKey = (typeof KPI_CARDS)[number]['key'];

export const CREDIT_LINE =
  '© 2026 Syed Safiur Rahaman • Conceptualized & Developed with AI-Assisted Coding';
