import ExcelJS from 'exceljs';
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

interface BuildExcelParams {
  user: ReportUser;
  currency: ReportCurrency;
  dateRange: { from: Date; to: Date };
  summary: ReportSummary;
  transactions: Transaction[];
}

const APP_NAME = 'FinTrack';
const CREDIT = '© 2026 Syed Safiur Rahaman • Conceptualized & Developed with AI-Assisted Coding';

// Palette (ARGB hex)
const C = {
  primary: 'FF10B981',
  primaryDark: 'FF047857',
  white: 'FFFFFFFF',
  soft: 'FFF3F4F6',
  stripe: 'FFF9FAFB',
  border: 'FFE5E7EB',
  ink: 'FF111827',
  mute: 'FF6B7280',
  income: 'FF16A34A',
  expense: 'FFDC2626',
  balance: 'FF2563EB',
  headerBg: 'FF065F46',
};

const border = {
  top: { style: 'thin' as const, color: { argb: C.border } },
  left: { style: 'thin' as const, color: { argb: C.border } },
  bottom: { style: 'thin' as const, color: { argb: C.border } },
  right: { style: 'thin' as const, color: { argb: C.border } },
};

const currencyFmt = (symbol: string) =>
  `"${symbol}"#,##0.00;[Red]"-${symbol}"#,##0.00;"—"`;

function styleTitleBanner(
  ws: ExcelJS.Worksheet,
  row: number,
  colSpan: number,
  title: string,
  subtitle: string
) {
  ws.mergeCells(row, 1, row, colSpan);
  const c = ws.getCell(row, 1);
  c.value = { richText: [
    { text: `${APP_NAME}   `, font: { bold: true, size: 18, color: { argb: C.white }, name: 'Calibri' } },
    { text: title, font: { size: 12, color: { argb: 'FFDCFCE7' }, name: 'Calibri' } },
  ]} as any;
  c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.primary } };
  c.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(row).height = 34;

  ws.mergeCells(row + 1, 1, row + 1, colSpan);
  const s = ws.getCell(row + 1, 1);
  s.value = subtitle;
  s.font = { size: 9, color: { argb: C.white }, italic: true };
  s.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.primaryDark } };
  s.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(row + 1).height = 18;
}

function styleTableHeader(row: ExcelJS.Row) {
  row.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.headerBg } };
    cell.font = { bold: true, color: { argb: C.white }, size: 10 };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = border;
  });
  row.height = 24;
}

function stripeRows(ws: ExcelJS.Worksheet, from: number, to: number, cols: number) {
  for (let r = from; r <= to; r++) {
    const row = ws.getRow(r);
    const isAlt = (r - from) % 2 === 1;
    for (let c = 1; c <= cols; c++) {
      const cell = row.getCell(c);
      cell.border = border;
      if (isAlt) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.stripe } };
      }
    }
    row.height = 18;
  }
}

export async function buildComprehensiveReportExcel({
  user,
  currency,
  dateRange,
  summary,
  transactions,
}: BuildExcelParams): Promise<Blob> {
  const wb = new ExcelJS.Workbook();
  wb.creator = APP_NAME;
  wb.company = APP_NAME;
  wb.created = new Date();

  const fmt = currencyFmt(currency.symbol);
  const period = `${format(dateRange.from, 'dd MMM yyyy')} — ${format(dateRange.to, 'dd MMM yyyy')}`;
  const footerText = `&L&"Calibri,Bold"&10${APP_NAME}&C&"Calibri,Italic"&8${CREDIT}&R&"Calibri,Regular"&9Page &P of &N`;
  const headerText = `&C&"Calibri,Bold"&12${APP_NAME} — Financial Report`;

  const applyPage = (ws: ExcelJS.Worksheet) => {
    ws.pageSetup = {
      orientation: 'landscape',
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.5, right: 0.5, top: 0.7, bottom: 0.7, header: 0.3, footer: 0.3 },
    };
    ws.headerFooter.oddHeader = headerText;
    ws.headerFooter.oddFooter = footerText;
    ws.headerFooter.evenHeader = headerText;
    ws.headerFooter.evenFooter = footerText;
    ws.views = [{ showGridLines: false }];
  };

  // ---------------- Summary Sheet ----------------
  const s1 = wb.addWorksheet('Summary', {
    properties: { defaultRowHeight: 18, tabColor: { argb: C.primary } },
  });
  applyPage(s1);
  // 6 columns so the three KPI cards (2 columns each) are exactly equal width
  s1.columns = [
    { width: 22 }, { width: 22 }, { width: 22 }, { width: 22 }, { width: 22 }, { width: 22 },
  ];

  styleTitleBanner(s1, 1, 6, 'Comprehensive Financial Statement', period);


  // Info block (label + value on same row)
  const infoStart = 4;
  const info = [
    ['Account Holder', user.name || 'N/A', '', 'Currency', `${currency.code}`],
    ['Email', user.email || 'N/A', '', 'Report Period', period],
    ['Generated On', format(new Date(), 'dd MMM yyyy, HH:mm'), '', 'Total Records', transactions.length],
  ];
  info.forEach((r, i) => {
    const row = s1.getRow(infoStart + i);
    r.forEach((v, ci) => {
      const cell = row.getCell(ci + 1);
      cell.value = v as any;
      if (ci === 0 || ci === 3) {
        cell.font = { bold: true, color: { argb: C.mute }, size: 9 };
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      } else if (ci === 2) {
        // spacer
      } else {
        cell.font = { color: { argb: C.ink }, size: 10 };
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }
    });
    row.height = 20;
  });

  // Summary cards row
  const cardsRow = infoStart + info.length + 2;
  const cardColors: Record<string, string> = {
    income: C.income,
    expenses: C.expense,
    balance: C.balance,
  };
  const cards = KPI_CARDS.map((c) => ({
    label: c.label.toUpperCase(),
    value: summary[c.key],
    color: cardColors[c.key],
  }));

  cards.forEach((card, i) => {
    const col = 1 + i * 2;
    // header
    const h = s1.getCell(cardsRow, col);
    s1.mergeCells(cardsRow, col, cardsRow, col + 1);
    h.value = card.label;
    h.font = { bold: true, size: 9, color: { argb: C.white } };
    h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: card.color } };
    h.alignment = { vertical: 'middle', horizontal: 'center' };
    h.border = border;
    const h2 = s1.getCell(cardsRow, col + 1);
    h2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: card.color } };
    h2.border = border;
    s1.getRow(cardsRow).height = 22;

    const v = s1.getCell(cardsRow + 1, col);
    s1.mergeCells(cardsRow + 1, col, cardsRow + 1, col + 1);
    v.value = card.value;
    v.numFmt = fmt;
    v.font = { bold: true, size: 16, color: { argb: card.color } };
    v.alignment = { vertical: 'middle', horizontal: 'center' };
    v.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.white } };
    v.border = border;
    const v2 = s1.getCell(cardsRow + 1, col + 1);
    v2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.white } };
    v2.border = border;
    s1.getRow(cardsRow + 1).height = 34;
  });

  // ---------------- Categories Sheet ----------------
  const s2 = wb.addWorksheet('Categories');
  applyPage(s2);
  s2.columns = [
    { header: 'Category', width: 28 },
    { header: 'Income', width: 18 },
    { header: 'Expense', width: 18 },
    { header: 'Net', width: 18 },
    { header: 'Transactions', width: 15 },
  ];
  styleTitleBanner(s2, 1, 5, 'Category Breakdown', period);
  s2.spliceRows(3, 0, []); // spacer
  const catHeaderRow = 4;
  const headerRow = s2.getRow(catHeaderRow);
  headerRow.values = ['Category', 'Income', 'Expense', 'Net', 'Transactions'];
  styleTableHeader(headerRow);

  const catTotals: Record<string, { income: number; expense: number; count: number }> = {};
  transactions.forEach((t) => {
    const info = CATEGORY_INFO[t.category] || CATEGORY_INFO.other;
    const name = info.label;
    if (!catTotals[name]) catTotals[name] = { income: 0, expense: 0, count: 0 };
    if (t.type === 'income') catTotals[name].income += t.amount;
    else catTotals[name].expense += t.amount;
    catTotals[name].count += 1;
  });
  const catEntries = Object.entries(catTotals).sort(
    (a, b) => (b[1].income + b[1].expense) - (a[1].income + a[1].expense)
  );
  const catStart = catHeaderRow + 1;
  catEntries.forEach(([name, t], i) => {
    const row = s2.getRow(catStart + i);
    row.getCell(1).value = name;
    row.getCell(1).font = { bold: true, color: { argb: C.ink } };
    row.getCell(2).value = t.income;
    row.getCell(2).numFmt = fmt;
    row.getCell(2).font = { color: { argb: C.income } };
    row.getCell(3).value = t.expense;
    row.getCell(3).numFmt = fmt;
    row.getCell(3).font = { color: { argb: C.expense } };
    row.getCell(4).value = t.income - t.expense;
    row.getCell(4).numFmt = fmt;
    row.getCell(4).font = { bold: true };
    row.getCell(5).value = t.count;
    row.getCell(5).alignment = { horizontal: 'center' };
    [2, 3, 4].forEach((c) => (row.getCell(c).alignment = { horizontal: 'right' }));
  });
  const catEnd = catStart + Math.max(catEntries.length - 1, 0);
  if (catEntries.length) stripeRows(s2, catStart, catEnd, 5);
  s2.views = [{ showGridLines: false, state: 'frozen', ySplit: catHeaderRow }];

  // ---------------- Transactions Sheet ----------------
  const s3 = wb.addWorksheet('Transactions');
  applyPage(s3);
  s3.columns = [
    { width: 13 }, // date
    { width: 10 }, // type
    { width: 18 }, // category
    { width: 34 }, // description
    { width: 15 }, // credit
    { width: 15 }, // debit
    { width: 16 }, // balance
    { width: 18 }, // from/to
    { width: 26 }, // remarks
  ];
  styleTitleBanner(s3, 1, 9, 'Transaction Ledger', period);
  s3.getRow(3).values = [];
  const txnHeaderRow = 4;
  const txnHeader = s3.getRow(txnHeaderRow);
  txnHeader.values = ['Date', 'Type', 'Category', 'Description', 'Credit', 'Debit', 'Balance', 'From / To', 'Remarks'];
  styleTableHeader(txnHeader);

  const sorted = [...transactions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  let running = 0;
  const txnStart = txnHeaderRow + 1;
  sorted.forEach((t, i) => {
    const credit = t.type === 'income' ? t.amount : 0;
    const debit = t.type === 'expense' ? t.amount : 0;
    running += credit - debit;
    const row = s3.getRow(txnStart + i);
    row.getCell(1).value = format(new Date(t.date), 'dd MMM yyyy');
    row.getCell(2).value = t.type === 'income' ? 'Credit' : 'Debit';
    row.getCell(2).font = {
      bold: true,
      color: { argb: t.type === 'income' ? C.income : C.expense },
    };
    row.getCell(2).alignment = { horizontal: 'center' };
    row.getCell(3).value = (CATEGORY_INFO[t.category] || CATEGORY_INFO.other).label;
    row.getCell(4).value = t.description;
    row.getCell(5).value = credit || null;
    row.getCell(5).numFmt = fmt;
    row.getCell(5).font = { color: { argb: C.income } };
    row.getCell(6).value = debit || null;
    row.getCell(6).numFmt = fmt;
    row.getCell(6).font = { color: { argb: C.expense } };
    row.getCell(7).value = running;
    row.getCell(7).numFmt = fmt;
    row.getCell(7).font = { bold: true, color: { argb: running < 0 ? C.expense : C.ink } };
    row.getCell(8).value = (t.type === 'income' ? t.creditFrom : t.debitTo) || '—';
    row.getCell(9).value = t.remarks || '';
    [5, 6, 7].forEach((c) => (row.getCell(c).alignment = { horizontal: 'right' }));
  });
  const txnEnd = txnStart + Math.max(sorted.length - 1, 0);
  if (sorted.length) stripeRows(s3, txnStart, txnEnd, 9);

  // Totals footer
  const totalRow = s3.getRow(txnEnd + 2);
  totalRow.getCell(4).value = 'TOTALS';
  totalRow.getCell(4).font = { bold: true, size: 11, color: { argb: C.white } };
  totalRow.getCell(4).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.headerBg } };
  totalRow.getCell(4).alignment = { horizontal: 'right' };
  totalRow.getCell(5).value = summary.income;
  totalRow.getCell(5).numFmt = fmt;
  totalRow.getCell(5).font = { bold: true, color: { argb: C.white } };
  totalRow.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.income } };
  totalRow.getCell(6).value = summary.expenses;
  totalRow.getCell(6).numFmt = fmt;
  totalRow.getCell(6).font = { bold: true, color: { argb: C.white } };
  totalRow.getCell(6).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.expense } };
  totalRow.getCell(7).value = summary.balance;
  totalRow.getCell(7).numFmt = fmt;
  totalRow.getCell(7).font = { bold: true, color: { argb: C.white } };
  totalRow.getCell(7).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.balance } };
  [4, 5, 6, 7].forEach((c) => {
    totalRow.getCell(c).alignment = { horizontal: c === 4 ? 'right' : 'right', vertical: 'middle' };
    totalRow.getCell(c).border = border;
  });
  totalRow.height = 26;

  s3.views = [{ showGridLines: false, state: 'frozen', ySplit: txnHeaderRow }];
  s3.autoFilter = {
    from: { row: txnHeaderRow, column: 1 },
    to: { row: txnHeaderRow, column: 9 },
  };

  const buffer = await wb.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
