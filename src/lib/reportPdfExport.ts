import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { CATEGORY_INFO, Transaction } from '@/types';

interface ReportUser {
  name?: string | null;
  email?: string | null;
}

interface ReportCurrency {
  code: string;
  symbol: string;
}

interface ReportSummary {
  income: number;
  expenses: number;
  balance: number;
}

interface BuildComprehensiveReportPdfParams {
  user: ReportUser;
  currency: ReportCurrency;
  dateRange: {
    from: Date;
    to: Date;
  };
  summary: ReportSummary;
  transactions: Transaction[];
  formatAmount: (amount: number) => string;
}

export function buildComprehensiveReportPdf({
  user,
  currency,
  dateRange,
  summary,
  transactions,
  formatAmount,
}: BuildComprehensiveReportPdfParams): Blob {
  const sortedTransactions = [...transactions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const docWithTable = doc as jsPDF & { lastAutoTable?: { finalY: number } };

  doc.setFontSize(18);
  doc.text('FinTrack Comprehensive Financial Report', 40, 48);

  doc.setFontSize(10);
  doc.text(`Generated: ${format(new Date(), 'yyyy-MM-dd HH:mm:ss')}`, 40, 70);
  doc.text(`User: ${user.name || 'N/A'}`, 40, 85);
  doc.text(`Email: ${user.email || 'N/A'}`, 40, 100);
  doc.text(`Currency: ${currency.symbol} ${currency.code}`, 40, 115);
  doc.text(
    `Period: ${format(dateRange.from, 'MMM d, yyyy')} - ${format(dateRange.to, 'MMM d, yyyy')}`,
    40,
    130,
  );

  autoTable(doc, {
    startY: 145,
    head: [['Summary', 'Amount']],
    body: [
      ['Total Income', formatAmount(summary.income)],
      ['Total Expenses', formatAmount(summary.expenses)],
      ['Net Balance', formatAmount(summary.balance)],
    ],
    styles: { fontSize: 10, cellPadding: 6 },
    headStyles: { fontStyle: 'bold' },
  });

  const categoryTotals = sortedTransactions.reduce<Record<string, { income: number; expense: number }>>(
    (acc, transaction) => {
      const categoryName = (CATEGORY_INFO[transaction.category] || CATEGORY_INFO.other).label;
      if (!acc[categoryName]) {
        acc[categoryName] = { income: 0, expense: 0 };
      }
      if (transaction.type === 'income') {
        acc[categoryName].income += transaction.amount;
      } else {
        acc[categoryName].expense += transaction.amount;
      }
      return acc;
    },
    {},
  );

  const categoryRows = Object.entries(categoryTotals)
    .map(([category, totals]) => [
      category,
      formatAmount(totals.income),
      formatAmount(totals.expense),
      formatAmount(totals.income - totals.expense),
    ]);

  autoTable(doc, {
    startY: (docWithTable.lastAutoTable?.finalY || 145) + 18,
    head: [['Category Breakdown', 'Income', 'Expense', 'Net']],
    body: categoryRows.length > 0 ? categoryRows : [['No category data', '-', '-', '-']],
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fontStyle: 'bold' },
  });

  let runningBalance = 0;
  const transactionRows = sortedTransactions.map((transaction) => {
    const credit = transaction.type === 'income' ? transaction.amount : 0;
    const debit = transaction.type === 'expense' ? transaction.amount : 0;
    runningBalance += credit - debit;

    return [
      format(new Date(transaction.date), 'yyyy-MM-dd HH:mm'),
      transaction.type,
      (CATEGORY_INFO[transaction.category] || CATEGORY_INFO.other).label,
      transaction.description,
      credit > 0 ? credit.toFixed(2) : '-',
      debit > 0 ? debit.toFixed(2) : '-',
      runningBalance.toFixed(2),
      transaction.type === 'income' ? (transaction.creditFrom || '-') : (transaction.debitTo || '-'),
      transaction.remarks || '-',
    ];
  });

  autoTable(doc, {
    startY: (docWithTable.lastAutoTable?.finalY || 220) + 18,
    head: [['Date', 'Type', 'Category', 'Description', 'Credit', 'Debit', 'Balance', 'From/To', 'Remarks']],
    body: transactionRows.length > 0 ? transactionRows : [['No transactions found', '-', '-', '-', '-', '-', '-', '-', '-']],
    styles: { fontSize: 8, cellPadding: 4, overflow: 'linebreak' },
    headStyles: { fontStyle: 'bold' },
    columnStyles: {
      3: { cellWidth: 120 },
      7: { cellWidth: 90 },
      8: { cellWidth: 90 },
    },
  });

  return doc.output('blob');
}