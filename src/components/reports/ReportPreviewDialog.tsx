import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FileText, FileSpreadsheet, FileJson } from 'lucide-react';
import { formatPeriod, formatSafeAmount } from '@/lib/currencyFormat';
import { CATEGORY_INFO, Transaction } from '@/types';
import { format } from 'date-fns';

interface Props {
  open: boolean;
  onClose: () => void;
  user: { name?: string | null; email?: string | null };
  currency: { code: string; symbol: string };
  dateRange: { from: Date; to: Date };
  summary: { income: number; expenses: number; balance: number };
  transactions: Transaction[];
  onExportPdf: () => void;
  onExportExcel: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
}

export function ReportPreviewDialog({
  open,
  onClose,
  user,
  currency,
  dateRange,
  summary,
  transactions,
  onExportPdf,
  onExportExcel,
  onExportCsv,
  onExportJson,
}: Props) {
  const period = formatPeriod(dateRange.from, dateRange.to);
  const sample = [...transactions]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 8);

  const InfoRow = ({ label, value }: { label: string; value: string }) => (
    <div className="flex items-baseline gap-2 min-w-0">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground shrink-0">
        {label}
      </span>
      <span className="text-sm font-medium text-foreground truncate">{value}</span>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto bg-card border-white/10">
        <DialogHeader>
          <DialogTitle>Report Preview</DialogTitle>
        </DialogHeader>

        {/* Info block — matches PDF/Excel exactly */}
        <div className="rounded-lg border border-white/10 bg-white/5 p-4 space-y-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2 gap-x-6">
            <InfoRow label="Account Holder" value={user.name || 'N/A'} />
            <InfoRow label="Currency" value={`- ${currency.code}`} />
            <InfoRow label="Email" value={user.email || 'N/A'} />
            <InfoRow label="Period" value={period} />
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-white/10 p-3">
            <p className="text-[10px] uppercase text-muted-foreground">Total Income</p>
            <p className="text-sm font-bold text-income mt-1">
              {formatSafeAmount(summary.income, currency.symbol, currency.code)}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 p-3">
            <p className="text-[10px] uppercase text-muted-foreground">Total Expenses</p>
            <p className="text-sm font-bold text-expense mt-1">
              {formatSafeAmount(summary.expenses, currency.symbol, currency.code)}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 p-3">
            <p className="text-[10px] uppercase text-muted-foreground">Net Balance</p>
            <p className={`text-sm font-bold mt-1 ${summary.balance >= 0 ? 'text-income' : 'text-expense'}`}>
              {formatSafeAmount(summary.balance, currency.symbol, currency.code)}
            </p>
          </div>
        </div>

        {/* Ledger sample */}
        <div>
          <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">
            Ledger sample ({sample.length} of {transactions.length})
          </p>
          <div className="rounded-lg border border-white/10 overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-white/5">
                <tr>
                  <th className="text-left px-2 py-2 font-semibold">Date</th>
                  <th className="text-left px-2 py-2 font-semibold">Category</th>
                  <th className="text-left px-2 py-2 font-semibold">From / To</th>
                  <th className="text-right px-2 py-2 font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {sample.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-2 py-4 text-center text-muted-foreground">
                      No transactions in this period
                    </td>
                  </tr>
                )}
                {sample.map((t) => (
                  <tr key={t.id} className="border-t border-white/5">
                    <td className="px-2 py-2 whitespace-nowrap">
                      {format(new Date(t.date), 'dd MMM yyyy')}
                    </td>
                    <td className="px-2 py-2 truncate max-w-[120px]">
                      {(CATEGORY_INFO[t.category] || CATEGORY_INFO.other).label}
                    </td>
                    <td className="px-2 py-2 truncate max-w-[160px]">
                      {(t.type === 'income' ? t.creditFrom : t.debitTo) || '—'}
                    </td>
                    <td className={`px-2 py-2 text-right font-medium whitespace-nowrap ${t.type === 'income' ? 'text-income' : 'text-expense'}`}>
                      {formatSafeAmount(t.amount, currency.symbol, currency.code)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <DialogFooter className="flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={onExportCsv}>
            <FileSpreadsheet className="w-4 h-4 mr-2" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={onExportJson}>
            <FileJson className="w-4 h-4 mr-2" /> JSON
          </Button>
          <Button variant="outline" size="sm" onClick={onExportExcel}>
            <FileSpreadsheet className="w-4 h-4 mr-2 text-emerald-500" /> Excel
          </Button>
          <Button size="sm" onClick={onExportPdf}>
            <FileText className="w-4 h-4 mr-2" /> PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
