import { useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, FileSpreadsheet, FileJson, Download } from 'lucide-react';
import { formatPeriod, formatSafeAmount } from '@/lib/currencyFormat';
import { getCategoryLabel } from '@/lib/categoryResolver';
import { LEDGER_COLUMNS, CREDIT_LINE, KPI_CARDS } from '@/lib/reportColumns';
import { CsvDelimiter, DELIMITER_LABELS } from '@/lib/reportPrefs';
import { buildReportCsv, buildReportJson } from '@/lib/reportCsvBuilder';
import { Transaction } from '@/types';
import { format } from 'date-fns';

interface Props {
  open: boolean;
  onClose: () => void;
  user: { name?: string | null; email?: string | null; bankName?: string | null; branchName?: string | null };
  currency: { code: string; symbol: string };
  dateRange: { from: Date; to: Date };
  summary: { income: number; expenses: number; balance: number };
  transactions: Transaction[];
  csvDelimiter: CsvDelimiter;
  csvBom: boolean;
  onCsvOptionsChange: (opts: { delimiter?: CsvDelimiter; bom?: boolean }) => void;
  onExportPdf: () => void;
  onExportExcel: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
}

const InfoBlock = ({
  user,
  currency,
  period,
}: {
  user: { name?: string | null; email?: string | null; bankName?: string | null; branchName?: string | null };
  currency: { code: string };
  period: string;
}) => (
  <div className="rounded-lg border border-white/10 bg-white/5 p-4">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2 gap-x-6">
      {[
        ['Account Holder', user.name || 'N/A'],
        ['Currency', `- ${currency.code}`],
        ['Email', user.email || 'N/A'],
        ['Bank', user.bankName || 'N/A'],
        ['Period', period],
        ['Branch', user.branchName || 'N/A'],
      ].map(([label, value]) => (
        <div key={label} className="flex items-baseline gap-2 min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground shrink-0">
            {label}
          </span>
          <span className="text-sm font-medium text-foreground truncate">{value}</span>
        </div>
      ))}
    </div>
  </div>
);

const FooterCredit = () => (
  <p className="text-[10px] text-muted-foreground text-center pt-2">© {CREDIT_LINE.slice(2)}</p>
);

export function ReportPreviewDialog({
  open,
  onClose,
  user,
  currency,
  dateRange,
  summary,
  transactions,
  csvDelimiter,
  csvBom,
  onCsvOptionsChange,
  onExportPdf,
  onExportExcel,
  onExportCsv,
  onExportJson,
}: Props) {
  const period = formatPeriod(dateRange.from, dateRange.to);
  const [tab, setTab] = useState<'pdf' | 'excel' | 'csv' | 'json'>('pdf');

  const sorted = useMemo(
    () => [...transactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [transactions],
  );
  const sample = sorted.slice(0, 8);

  const csvText = useMemo(
    () =>
      buildReportCsv({
        user,
        currency,
        dateRange,
        summary,
        transactions,
        delimiter: csvDelimiter,
        bom: csvBom,
      }),
    [user, currency, dateRange, summary, transactions, csvDelimiter, csvBom],
  );

  const jsonText = useMemo(
    () => buildReportJson({ user, currency, dateRange, summary, transactions }),
    [user, currency, dateRange, summary, transactions],
  );

  // For visual ledger preview (PDF/Excel) — flex basis mapped from column widths
  const totalPdfWidth = LEDGER_COLUMNS.reduce((s, c) => s + c.pdfWidth, 0);

  const buildRows = (withSymbol: boolean) =>
    sample.map((t, i) => {
      const credit = t.type === 'income' ? t.amount : 0;
      const debit = t.type === 'expense' ? t.amount : 0;
      const bal = sample
        .slice(0, i + 1)
        .reduce((s, x) => s + (x.type === 'income' ? x.amount : -x.amount), 0);
      const money = (n: number) =>
        withSymbol
          ? formatSafeAmount(n, currency.symbol, currency.code)
          : formatSafeAmount(n, '', '');
      return {
        id: t.id,
        date: format(new Date(t.date), 'dd MMM yyyy'),
        type: t.type === 'income' ? 'Credit' : 'Debit',
        category: getCategoryLabel(t.category),
        description: t.description,
        credit: credit > 0 ? money(credit) : '—',
        debit: debit > 0 ? money(debit) : '—',
        balance: money(bal),
        fromTo: (t.type === 'income' ? t.creditFrom : t.debitTo) || '—',
        isIncome: t.type === 'income',
      };
    });

  const renderLedger = (accent: string, withSymbol: boolean) => {
    const rows = buildRows(withSymbol);
    const headerFor = (c: (typeof LEDGER_COLUMNS)[number]) =>
      !withSymbol && (c.key === 'credit' || c.key === 'debit' || c.key === 'balance')
        ? `${c.header} (${currency.code})`
        : c.header;
    return (
    <div className="space-y-2">
      {/* Mobile: stacked cards — no horizontal scrolling */}
      <div className="sm:hidden space-y-2">
        <div className={`${accent} text-white rounded-t-lg px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide`}>
          Transaction Ledger
        </div>
        {rows.length === 0 && (
          <p className="text-center text-xs text-muted-foreground py-4">No transactions in this period</p>
        )}
        {rows.map((r) => (
          <div key={r.id} className="rounded-lg border border-white/10 p-2.5 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium truncate">{r.description}</p>
                <p className="text-[10px] text-muted-foreground">
                  {r.date} • {r.category}
                </p>
              </div>
              <p className={`text-xs font-semibold shrink-0 ${r.isIncome ? 'text-income' : 'text-expense'}`}>
                {r.isIncome ? r.credit : r.debit}
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
              <span className="truncate">{r.isIncome ? 'From' : 'To'}: {r.fromTo}</span>
              <span className="font-semibold text-foreground shrink-0">Bal {r.balance}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop/tablet: full table */}
      <div className="hidden sm:block rounded-lg border border-white/10">
        <table className="w-full text-[11px]" style={{ tableLayout: 'fixed' }}>
          <colgroup>
            {LEDGER_COLUMNS.map((c) => (
              <col key={c.key} style={{ width: `${(c.pdfWidth / totalPdfWidth) * 100}%` }} />
            ))}
          </colgroup>
          <thead>
            <tr className={`${accent} text-white`}>
              {LEDGER_COLUMNS.map((c) => (
                <th
                  key={c.key}
                  className="px-2 py-2 font-semibold text-[10px] uppercase tracking-wide"
                  style={{ textAlign: c.align }}
                >
                  {headerFor(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={LEDGER_COLUMNS.length} className="px-2 py-6 text-center text-muted-foreground">
                  No transactions in this period
                </td>
              </tr>
            )}
            {rows.map((r, i) => (
              <tr key={r.id} className={i % 2 ? 'bg-white/5' : ''}>
                {LEDGER_COLUMNS.map((c) => {
                  const v = r[c.key as keyof typeof r] as string;
                  const tone =
                    c.key === 'credit'
                      ? 'text-income'
                      : c.key === 'debit'
                      ? 'text-expense'
                      : c.key === 'balance'
                      ? 'font-semibold'
                      : '';
                  return (
                    <td
                      key={c.key}
                      className={`px-2 py-1.5 truncate ${tone}`}
                      style={{ textAlign: c.align }}
                    >
                      {v}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    );
  };


  const SummaryCards = () => (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {KPI_CARDS.map((c) => {
        const v = summary[c.key];
        const tone =
          c.key === 'income'
            ? 'text-income'
            : c.key === 'expenses'
            ? 'text-expense'
            : v >= 0
            ? 'text-income'
            : 'text-expense';
        return (
          <div key={c.key} className="rounded-lg border border-white/10 p-2 sm:p-3 min-w-0">
            <p className="text-[10px] uppercase text-muted-foreground">{c.label}</p>
            <p className={`text-[11px] sm:text-sm font-bold mt-1 break-words ${tone}`}>
              {formatSafeAmount(v, currency.symbol, currency.code)}
            </p>
          </div>
        );
      })}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl w-[calc(100vw-1.5rem)] max-h-[90vh] overflow-x-hidden overflow-y-auto bg-card border-white/10">
        <DialogHeader>
          <DialogTitle>Report Preview</DialogTitle>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="pdf"><FileText className="w-4 h-4 mr-1" /> PDF</TabsTrigger>
            <TabsTrigger value="excel"><FileSpreadsheet className="w-4 h-4 mr-1" /> Excel</TabsTrigger>
            <TabsTrigger value="csv"><FileSpreadsheet className="w-4 h-4 mr-1" /> CSV</TabsTrigger>
            <TabsTrigger value="json"><FileJson className="w-4 h-4 mr-1" /> JSON</TabsTrigger>
          </TabsList>

          {/* PDF */}
          <TabsContent value="pdf" className="space-y-3 mt-4">
            <div className="rounded-lg overflow-hidden border border-white/10">
              <div className="bg-emerald-600 text-white px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="font-bold text-lg">FinTrack</p>
                  <p className="text-[10px] opacity-90">Personal Finance Report</p>
                </div>
                <p className="text-[10px] opacity-90">Comprehensive Statement</p>
              </div>
              <div className="bg-emerald-800 h-1" />
              <div className="p-4 space-y-3 bg-background">
                <InfoBlock user={user} currency={currency} period={period} />
                <SummaryCards />
                {renderLedger('bg-emerald-800', false)}
                <FooterCredit />
              </div>
            </div>
          </TabsContent>

          {/* Excel */}
          <TabsContent value="excel" className="space-y-3 mt-4">
            <div className="rounded-lg overflow-hidden border border-white/10">
              <div className="bg-emerald-500 text-white px-4 py-3">
                <p className="font-bold text-lg">FinTrack — Comprehensive Financial Statement</p>
                <p className="text-[10px] italic opacity-90">{period}</p>
              </div>
              <div className="p-4 space-y-3 bg-background">
                <InfoBlock user={user} currency={currency} period={period} />
                <SummaryCards />
                {renderLedger('bg-emerald-900', true)}
                <FooterCredit />
              </div>
            </div>
          </TabsContent>

          {/* CSV */}
          <TabsContent value="csv" className="space-y-3 mt-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Delimiter</Label>
                <Select
                  value={csvDelimiter}
                  onValueChange={(v) => onCsvOptionsChange({ delimiter: v as CsvDelimiter })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10 h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-white/10">
                    {(Object.keys(DELIMITER_LABELS) as CsvDelimiter[]).map((d) => (
                      <SelectItem key={d} value={d}>{DELIMITER_LABELS[d]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end gap-2 pb-1">
                <Switch
                  id="bom"
                  checked={csvBom}
                  onCheckedChange={(v) => onCsvOptionsChange({ bom: v })}
                />
                <Label htmlFor="bom" className="text-xs cursor-pointer">
                  Include UTF-8 BOM (best for Excel)
                </Label>
              </div>
            </div>
            <pre className="text-[11px] bg-black/60 text-emerald-200 p-3 rounded-lg overflow-y-auto max-h-[45vh] font-mono whitespace-pre-wrap break-words">
{csvText}
            </pre>
          </TabsContent>

          {/* JSON */}
          <TabsContent value="json" className="space-y-3 mt-4">
            <pre className="text-[11px] bg-black/60 text-emerald-200 p-3 rounded-lg overflow-y-auto max-h-[55vh] font-mono whitespace-pre-wrap break-words">
{jsonText}
            </pre>
          </TabsContent>
        </Tabs>

        <DialogFooter className="flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={onExportCsv}>
            <Download className="w-4 h-4 mr-2" /> Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={onExportJson}>
            <Download className="w-4 h-4 mr-2" /> Export JSON
          </Button>
          <Button variant="outline" size="sm" onClick={onExportExcel}>
            <Download className="w-4 h-4 mr-2" /> Export Excel
          </Button>
          <Button size="sm" onClick={onExportPdf}>
            <Download className="w-4 h-4 mr-2" /> Export PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
