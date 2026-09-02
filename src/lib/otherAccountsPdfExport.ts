import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';

interface ReportUser {
  name?: string | null;
  email?: string | null;
}

export interface OtherAccountReportEntry {
  type: 'credit' | 'debit';
  amount: number;
  note: string | null;
  date: string;
  linked?: boolean;
}

export interface OtherAccountReportItem {
  bank_name: string;
  holder_name: string;
  ownership: 'single' | 'joint';
  location: string | null;
  opening_balance: number;
  entries: OtherAccountReportEntry[];
}

interface BuildParams {
  user: ReportUser;
  currency: { code: string; symbol: string };
  accounts: OtherAccountReportItem[];
}

const BRAND = {
  primary: [16, 185, 129] as [number, number, number],
  primaryDark: [5, 122, 85] as [number, number, number],
  income: [22, 163, 74] as [number, number, number],
  expense: [220, 38, 38] as [number, number, number],
  balance: [37, 99, 235] as [number, number, number],
  ink: [17, 24, 39] as [number, number, number],
  mute: [107, 114, 128] as [number, number, number],
  soft: [243, 244, 246] as [number, number, number],
  border: [229, 231, 235] as [number, number, number],
  stripe: [249, 250, 251] as [number, number, number],
};

const APP_NAME = 'FinTrack';
const TITLE = 'Other Accounts Statement';

const fmtAmt = (n: number) => {
  const abs = Math.abs(n).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `-${abs}` : abs;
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
  doc.text(APP_NAME, pageWidth / 2, pageHeight / 2, { align: 'center', angle: 30 });
  doc.restoreGraphicsState();
}

function drawPageChrome(doc: jsPDF) {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(...BRAND.primary);
  doc.rect(0, 0, pageWidth, 60, 'F');
  doc.setFillColor(...BRAND.primaryDark);
  doc.rect(0, 60, pageWidth, 4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text(APP_NAME, 40, 32);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(220, 252, 231);
  doc.text('Other Accounts Report', 40, 48);

  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy, HH:mm')}`, pageWidth - 40, 32, {
    align: 'right',
  });
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(TITLE, pageWidth - 40, 48, { align: 'right' });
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
  doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - 40, pageHeight - 25, {
    align: 'right',
  });

  doc.setFontSize(7);
  doc.text(
    '© 2026 Syed Safiur Rahaman • Conceptualized & Developed with AI-Assisted Coding',
    pageWidth / 2,
    pageHeight - 14,
    { align: 'center' }
  );
}

function drawInfoBlock(doc: jsPDF, y: number, user: ReportUser, currencyCode: string, count: number) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const h = 56;
  doc.setFillColor(...BRAND.soft);
  doc.setDrawColor(...BRAND.border);
  doc.roundedRect(40, y, pageWidth - 80, h, 6, 6, 'FD');

  const rows = [
    [
      { label: 'Account Holder', value: user.name || 'N/A' },
      { label: 'Currency', value: currencyCode },
    ],
    [
      { label: 'Email', value: user.email || 'N/A' },
      { label: 'Accounts Covered', value: String(count) },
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
      const lw = doc.getTextWidth(label);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(...BRAND.ink);
      doc.text(String(item.value), cx + lw, ry);
    });
  });

  return y + h + 16;
}

function drawCards(
  doc: jsPDF,
  y: number,
  items: { label: string; value: number; color: [number, number, number] }[],
  currencyCode: string
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const gap = 12;
  const cardW = (pageWidth - 80 - gap * (items.length - 1)) / items.length;
  const cardH = 60;

  items.forEach((it, i) => {
    const x = 40 + i * (cardW + gap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...BRAND.border);
    doc.setLineWidth(0.8);
    doc.roundedRect(x, y, cardW, cardH, 6, 6, 'FD');
    doc.setFillColor(...it.color);
    doc.roundedRect(x, y, 4, cardH, 2, 2, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...BRAND.mute);
    doc.text(`${it.label.toUpperCase()} (${currencyCode})`, x + 14, y + 20);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(...it.color);
    doc.text(fmtAmt(it.value), x + 14, y + 42);
  });

  return y + cardH + 18;
}

export function buildOtherAccountsReportPdf({ user, currency, accounts }: BuildParams): Blob {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const code = currency.code;

  drawPageChrome(doc);
  let y = 84;
  y = drawInfoBlock(doc, y, user, code, accounts.length);

  const grand = accounts.reduce(
    (acc, a) => {
      const credits = a.entries.filter((e) => e.type === 'credit').reduce((s, e) => s + e.amount, 0);
      const debits = a.entries.filter((e) => e.type === 'debit').reduce((s, e) => s + e.amount, 0);
      acc.credits += credits;
      acc.debits += debits;
      acc.balance += a.opening_balance + credits - debits;
      return acc;
    },
    { credits: 0, debits: 0, balance: 0 }
  );

  y = drawCards(
    doc,
    y,
    [
      { label: 'Total Credits', value: grand.credits, color: BRAND.income },
      { label: 'Total Debits', value: grand.debits, color: BRAND.expense },
      { label: 'Total Balance', value: grand.balance, color: BRAND.balance },
    ],
    code
  );

  // Overview table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...BRAND.ink);
  doc.text('Accounts Overview', 40, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    head: [[
      'Bank',
      'Holder',
      'Type',
      'Location',
      `Opening (${code})`,
      `Credits (${code})`,
      `Debits (${code})`,
      `Balance (${code})`,
    ]],
    body: accounts.length
      ? accounts.map((a) => {
          const credits = a.entries.filter((e) => e.type === 'credit').reduce((s, e) => s + e.amount, 0);
          const debits = a.entries.filter((e) => e.type === 'debit').reduce((s, e) => s + e.amount, 0);
          return [
            a.bank_name,
            a.holder_name,
            a.ownership === 'joint' ? 'Joint' : 'Single',
            a.location || '—',
            fmtAmt(a.opening_balance),
            fmtAmt(credits),
            fmtAmt(debits),
            fmtAmt(a.opening_balance + credits - debits),
          ];
        })
      : [['No accounts', '—', '—', '—', '-', '-', '-', '-']],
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
    headStyles: { fillColor: BRAND.primary, textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: BRAND.stripe },
    columnStyles: {
      0: { cellWidth: 82, fontStyle: 'bold' },
      1: { cellWidth: 74 },
      2: { cellWidth: 38, halign: 'center' },
      3: { cellWidth: 60 },
      4: { cellWidth: 58, halign: 'right' },
      5: { cellWidth: 58, halign: 'right', textColor: BRAND.income },
      6: { cellWidth: 58, halign: 'right', textColor: BRAND.expense },
      7: { cellWidth: 62, halign: 'right', fontStyle: 'bold' },
    },
    didDrawPage: () => {
      if ((doc as any).internal.getCurrentPageInfo().pageNumber > 1) drawPageChrome(doc);
    },
  });

  // Per-account sections
  accounts.forEach((a, idx) => {
    doc.addPage();
    drawPageChrome(doc);
    let cy = 84;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...BRAND.ink);
    doc.text(`${idx + 1}. ${a.bank_name}`, 40, cy);
    cy += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...BRAND.mute);
    doc.text(
      `${a.holder_name}  •  ${a.ownership === 'joint' ? 'Joint' : 'Single'}${a.location ? `  •  ${a.location}` : ''}`,
      40,
      cy
    );
    cy += 18;

    const credits = a.entries.filter((e) => e.type === 'credit').reduce((s, e) => s + e.amount, 0);
    const debits = a.entries.filter((e) => e.type === 'debit').reduce((s, e) => s + e.amount, 0);
    const closing = a.opening_balance + credits - debits;

    cy = drawCards(
      doc,
      cy,
      [
        { label: 'Credits', value: credits, color: BRAND.income },
        { label: 'Debits', value: debits, color: BRAND.expense },
        { label: 'Closing Balance', value: closing, color: BRAND.balance },
      ],
      code
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...BRAND.ink);
    doc.text('Ledger', 40, cy);
    cy += 8;

    const sorted = [...a.entries].sort(
      (x, z) => new Date(x.date).getTime() - new Date(z.date).getTime()
    );
    let running = a.opening_balance;
    const rows = sorted.map((e) => {
      const cr = e.type === 'credit' ? e.amount : 0;
      const dr = e.type === 'debit' ? e.amount : 0;
      running += cr - dr;
      return [
        format(new Date(e.date), 'dd MMM yyyy'),
        e.type === 'credit' ? 'Credit' : 'Debit',
        e.note || '—',
        e.linked ? 'Main Account' : 'Manual',
        cr > 0 ? fmtAmt(cr) : '—',
        dr > 0 ? fmtAmt(dr) : '—',
        fmtAmt(running),
      ];
    });

    autoTable(doc, {
      startY: cy,
      head: [[
        'Date',
        'Type',
        'Particulars',
        'Source',
        `Credit (${code})`,
        `Debit (${code})`,
        `Balance (${code})`,
      ]],
      body: rows.length
        ? [
            ['—', '—', 'Opening Balance', '—', '—', '—', fmtAmt(a.opening_balance)],
            ...rows,
          ]
        : [['—', '—', 'Opening Balance', '—', '—', '—', fmtAmt(a.opening_balance)], ['—', '—', 'No entries recorded', '—', '—', '—', '—']],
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
      headStyles: { fillColor: BRAND.primaryDark, textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: BRAND.stripe },
      columnStyles: {
        0: { cellWidth: 62 },
        1: { cellWidth: 44, halign: 'center' },
        2: { cellWidth: 145 },
        3: { cellWidth: 62, halign: 'center' },
        4: { cellWidth: 58, halign: 'right', textColor: BRAND.income },
        5: { cellWidth: 58, halign: 'right', textColor: BRAND.expense },
        6: { cellWidth: 66, halign: 'right', fontStyle: 'bold' },
      },
      didDrawPage: () => {
        if ((doc as any).internal.getCurrentPageInfo().pageNumber > 1) drawPageChrome(doc);
      },
    });
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawWatermark(doc);
    drawFooter(doc, p, totalPages);
  }

  return doc.output('blob');
}
