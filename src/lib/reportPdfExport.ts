import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { CATEGORY_INFO, Transaction } from '@/types';
import { KPI_CARDS } from '@/lib/reportColumns';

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
  dateRange: { from: Date; to: Date };
  summary: ReportSummary;
  transactions: Transaction[];
  formatAmount: (amount: number) => string;
}

const BRAND = {
  primary: [16, 185, 129] as [number, number, number],   // emerald-500
  primaryDark: [5, 122, 85] as [number, number, number], // emerald-700
  income: [22, 163, 74] as [number, number, number],     // green-600
  expense: [220, 38, 38] as [number, number, number],    // red-600
  balance: [37, 99, 235] as [number, number, number],    // blue-600
  ink: [17, 24, 39] as [number, number, number],         // gray-900
  mute: [107, 114, 128] as [number, number, number],     // gray-500
  soft: [243, 244, 246] as [number, number, number],     // gray-100
  border: [229, 231, 235] as [number, number, number],   // gray-200
  stripe: [249, 250, 251] as [number, number, number],   // gray-50
};

const APP_NAME = 'FinTrack';

// jsPDF's built-in helvetica uses WinAnsi encoding and cannot render many
// currency glyphs (₹, ₨, ৳, ₦, etc.) — they show up as "¹" or blank boxes.
// Fall back to the ISO code prefix for those, keep the symbol for ASCII-safe ones.
const WINANSI_SAFE = /^[\x20-\x7E€£¥¢]+$/;
const safeSymbol = (symbol: string, code: string) =>
  WINANSI_SAFE.test(symbol) ? symbol : `${code} `;

const fmtAmt = (n: number, symbol: string) => {
  const abs = Math.abs(n).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-${symbol}${abs}` : `${symbol}${abs}`;
};

function drawWatermark(doc: jsPDF) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.saveGraphicsState();
  // @ts-ignore - jsPDF GState typing
  doc.setGState(new (doc as any).GState({ opacity: 0.06 }));
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(90);
  doc.setTextColor(...BRAND.primary);
  doc.text(APP_NAME, pageWidth / 2, pageHeight / 2, {
    align: 'center',
    angle: 30,
  });
  doc.restoreGraphicsState();
}

function drawPageChrome(doc: jsPDF, title: string) {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(...BRAND.primary);
  doc.rect(0, 0, pageWidth, 60, 'F');
  doc.setFillColor(...BRAND.primaryDark);
  doc.rect(0, 60, pageWidth, 4, 'F');

  // App wordmark
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text(APP_NAME, 40, 32);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(220, 252, 231);
  doc.text('Personal Finance Report', 40, 48);

  // Right meta
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  const generated = `Generated: ${format(new Date(), 'dd MMM yyyy, HH:mm')}`;
  doc.text(generated, pageWidth - 40, 32, { align: 'right' });
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(title, pageWidth - 40, 48, { align: 'right' });
}

function drawFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setDrawColor(...BRAND.border);
  doc.setLineWidth(0.5);
  doc.line(40, pageHeight - 40, pageWidth - 40, pageHeight - 40);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...BRAND.primaryDark);
  doc.text(APP_NAME, 40, pageHeight - 25);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...BRAND.mute);

  doc.text(
    `Page ${pageNum} of ${totalPages}`,
    pageWidth - 40,
    pageHeight - 25,
    { align: 'right' }
  );

  doc.setFontSize(7);
  doc.setTextColor(...BRAND.mute);
  doc.text(
    '© 2026 Syed Safiur Rahaman • Conceptualized & Developed with AI-Assisted Coding',
    pageWidth / 2,
    pageHeight - 14,
    { align: 'center' }
  );
}

function drawSummaryCards(
  doc: jsPDF,
  y: number,
  summary: ReportSummary,
  symbol: string,
  currencyCode: string
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const gap = 12;
  const cardW = (pageWidth - 80 - gap * 2) / 3;
  const cardH = 60;
  const values: Record<string, number> = {
    income: summary.income,
    expenses: summary.expenses,
    balance: summary.balance,
  };
  const colors: Record<string, [number, number, number]> = {
    income: BRAND.income,
    expenses: BRAND.expense,
    balance: BRAND.balance,
  };
  const items = KPI_CARDS.map((c) => ({
    label: c.label,
    value: values[c.key],
    color: colors[c.key],
  }));


  items.forEach((it, i) => {
    const x = 40 + i * (cardW + gap);
    // Card body
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...BRAND.border);
    doc.setLineWidth(0.8);
    doc.roundedRect(x, y, cardW, cardH, 6, 6, 'FD');
    // Accent bar
    doc.setFillColor(...it.color);
    doc.roundedRect(x, y, 4, cardH, 2, 2, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...BRAND.mute);
    doc.text(`${it.label.toUpperCase()} (${currencyCode})`, x + 14, y + 20);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...it.color);
    doc.text(fmtAmt(it.value, symbol), x + 14, y + 42);
  });

  return y + cardH + 18;
}

function drawInfoBlock(
  doc: jsPDF,
  y: number,
  user: ReportUser,
  currency: ReportCurrency,
  dateRange: { from: Date; to: Date }
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const h = 56;
  doc.setFillColor(...BRAND.soft);
  doc.setDrawColor(...BRAND.border);
  doc.roundedRect(40, y, pageWidth - 80, h, 6, 6, 'FD');

  const rows = [
    [
      { label: 'Account Holder', value: user.name || 'N/A' },
      { label: 'Currency', value: currency.code },
    ],
    [
      { label: 'Email', value: user.email || 'N/A' },
      { label: 'Period', value: `${format(dateRange.from, 'dd MMM yyyy')} — ${format(dateRange.to, 'dd MMM yyyy')}` },
    ],
  ];

  const colW = (pageWidth - 80) / 2;
  rows.forEach((row, ri) => {
    const ry = y + 22 + ri * 22;
    row.forEach((item, ci) => {
      const cx = 52 + ci * colW;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...BRAND.mute);
      const label = `${item.label.toUpperCase()}  `;
      doc.text(label, cx, ry);
      const labelWidth = doc.getTextWidth(label);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(...BRAND.ink);
      doc.text(String(item.value), cx + labelWidth, ry);
    });
  });

  return y + h + 16;
}

export function buildComprehensiveReportPdf({
  user,
  currency,
  dateRange,
  summary,
  transactions,
  formatAmount: _formatAmount,
}: BuildComprehensiveReportPdfParams): Blob {
  // Amounts are printed as plain numbers; the currency code lives in the
  // card labels and column headers instead of repeating on every value.
  const symbol = '';
  const sortedTransactions = [...transactions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  drawPageChrome(doc, 'Comprehensive Statement');

  let cursorY = 84;
  cursorY = drawInfoBlock(doc, cursorY, user, currency, dateRange);
  cursorY = drawSummaryCards(doc, cursorY, summary, symbol, currency.code);

  // Section: Category Breakdown
  const categoryTotals = sortedTransactions.reduce<
    Record<string, { income: number; expense: number }>
  >((acc, t) => {
    const name = (CATEGORY_INFO[t.category] || CATEGORY_INFO.other).label;
    if (!acc[name]) acc[name] = { income: 0, expense: 0 };
    if (t.type === 'income') acc[name].income += t.amount;
    else acc[name].expense += t.amount;
    return acc;
  }, {});

  const categoryRows = Object.entries(categoryTotals)
    .sort((a, b) => (b[1].income + b[1].expense) - (a[1].income + a[1].expense))
    .map(([category, totals]) => [
      category,
      fmtAmt(totals.income, symbol),
      fmtAmt(totals.expense, symbol),
      fmtAmt(totals.income - totals.expense, symbol),
    ]);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...BRAND.ink);
  doc.text('Category Breakdown', 40, cursorY);
  cursorY += 8;

  autoTable(doc, {
    startY: cursorY,
    head: [[
      'Category',
      `Income (${currency.code})`,
      `Expense (${currency.code})`,
      `Net (${currency.code})`,
    ]],
    body: categoryRows.length ? categoryRows : [['No data', '-', '-', '-']],
    theme: 'grid',
    margin: { left: 40, right: 40, bottom: 60 },
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 6,
      textColor: BRAND.ink,
      lineColor: BRAND.border,
      lineWidth: 0.4,
    },
    headStyles: {
      fillColor: BRAND.primary,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'left',
    },
    alternateRowStyles: { fillColor: BRAND.stripe },
    columnStyles: {
      0: { fontStyle: 'bold' },
      1: { halign: 'right', textColor: BRAND.income },
      2: { halign: 'right', textColor: BRAND.expense },
      3: { halign: 'right', fontStyle: 'bold' },
    },
  });

  const afterCat = (doc as any).lastAutoTable?.finalY || cursorY;
  cursorY = afterCat + 24;

  // Section: Transaction Ledger
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...BRAND.ink);
  if (cursorY > doc.internal.pageSize.getHeight() - 120) {
    doc.addPage();
    drawPageChrome(doc, 'Comprehensive Statement');
    cursorY = 84;
  }
  doc.text('Transaction Ledger', 40, cursorY);
  cursorY += 8;

  let runningBalance = 0;
  const transactionRows = sortedTransactions.map((t) => {
    const credit = t.type === 'income' ? t.amount : 0;
    const debit = t.type === 'expense' ? t.amount : 0;
    runningBalance += credit - debit;
    return [
      format(new Date(t.date), 'dd MMM yyyy'),
      t.type === 'income' ? 'Credit' : 'Debit',
      (CATEGORY_INFO[t.category] || CATEGORY_INFO.other).label,
      t.description,
      credit > 0 ? fmtAmt(credit, '') : '—',
      debit > 0 ? fmtAmt(debit, '') : '—',
      fmtAmt(runningBalance, ''),
      (t.type === 'income' ? t.creditFrom : t.debitTo) || '—',
    ];
  });

  autoTable(doc, {
    startY: cursorY,
    head: [['Date', 'Type', 'Category', 'Description', `Credit (${currency.code})`, `Debit (${currency.code})`, `Balance (${currency.code})`, 'From / To']],
    body: transactionRows.length
      ? transactionRows
      : [['—', '—', '—', 'No transactions in this period', '—', '—', '—', '—']],
    theme: 'grid',
    margin: { left: 40, right: 40, top: 84, bottom: 60 },
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 5,
      textColor: BRAND.ink,
      lineColor: BRAND.border,
      lineWidth: 0.3,
      overflow: 'linebreak',
      valign: 'middle',
    },
    headStyles: {
      fillColor: BRAND.primaryDark,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: { fillColor: BRAND.stripe },
    columnStyles: {
      0: { cellWidth: 58 },
      1: { cellWidth: 40, halign: 'center' },
      2: { cellWidth: 62 },
      3: { cellWidth: 108 },
      4: { halign: 'right', textColor: BRAND.income, cellWidth: 58 },
      5: { halign: 'right', textColor: BRAND.expense, cellWidth: 58 },
      6: { halign: 'right', fontStyle: 'bold', cellWidth: 62 },
      7: { cellWidth: 69, halign: 'left', overflow: 'linebreak' },
    },
    didDrawPage: () => {
      // Redraw chrome on pages that autoTable auto-adds
      if ((doc as any).internal.getCurrentPageInfo().pageNumber > 1) {
        drawPageChrome(doc, 'Comprehensive Statement');
      }
    },
  });

  // Watermark + footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawWatermark(doc);
    drawFooter(doc, p, totalPages);
  }

  return doc.output('blob');
}
