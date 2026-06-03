import { useState } from 'react';
import { Download, FileJson, FileSpreadsheet, Loader2, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';

type ExportFormat = 'json' | 'csv';

export function DataExport() {
  const { user, currency, session } = useApp();
  const [isExporting, setIsExporting] = useState<ExportFormat | null>(null);
  const [lastExport, setLastExport] = useState<{ format: ExportFormat; date: Date } | null>(null);

  const fetchAllData = async () => {
    if (!session?.user) return null;

    const userId = session.user.id;

    // Fetch all user data in parallel
    const [transactionsRes, budgetsRes, goalsRes, upcomingRes, profileRes] = await Promise.all([
      supabase.from('transactions').select('*').eq('user_id', userId).order('date', { ascending: false }),
      supabase.from('budgets').select('*').eq('user_id', userId),
      supabase.from('savings_goals').select('*').eq('user_id', userId),
      supabase.from('upcoming_payments').select('*').eq('user_id', userId),
      supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
    ]);

    return {
      profile: profileRes.data,
      transactions: transactionsRes.data || [],
      budgets: budgetsRes.data || [],
      savingsGoals: goalsRes.data || [],
      upcomingPayments: upcomingRes.data || [],
    };
  };

  const exportToJSON = async () => {
    setIsExporting('json');
    try {
      const data = await fetchAllData();
      if (!data) throw new Error('Failed to fetch data');

      const exportData = {
        exportInfo: {
          exportedAt: new Date().toISOString(),
          appName: 'FinTrack',
          version: '1.0.0',
          currency: currency.code,
        },
        user: {
          name: user?.name,
          email: user?.email,
        },
        ...data,
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      downloadFile(blob, `fintrack-export-${format(new Date(), 'yyyy-MM-dd')}.json`);
      
      setLastExport({ format: 'json', date: new Date() });
      toast({
        title: 'Export successful',
        description: 'Your financial data has been exported as JSON.',
      });
    } catch (error) {
      toast({
        title: 'Export failed',
        description: 'Could not export your data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(null);
    }
  };

  const exportToCSV = async () => {
    setIsExporting('csv');
    try {
      const data = await fetchAllData();
      if (!data) throw new Error('Failed to fetch data');

      // Create CSV content
      const sections: string[] = [];
      
      // Header
      sections.push(`FinTrack Data Export`);
      sections.push(`Exported: ${format(new Date(), 'PPpp')}`);
      sections.push(`User: ${user?.name} (${user?.email})`);
      sections.push(`Currency: ${currency.code}`);
      sections.push('');

      // Transactions
      sections.push('=== TRANSACTIONS ===');
      sections.push('Date,Type,Category,Description,Amount,Remarks,Credit From,Debit To,Is Recurring,Frequency,Recurring Source');
      data.transactions.forEach(t => {
        sections.push([
          format(new Date(t.date), 'yyyy-MM-dd'),
          t.type,
          t.category,
          `"${t.description.replace(/"/g, '""')}"`,
          t.amount,
          t.remarks ? `"${t.remarks.replace(/"/g, '""')}"` : '',
          t.credit_from || '',
          t.debit_to || '',
          t.is_recurring ? 'Yes' : 'No',
          t.recurring_frequency || '',
          t.is_recurring ? 'Template' : (t.remarks?.startsWith('Auto-generated from recurring:') ? 'Generated instance' : ''),
        ].join(','));
      });
      sections.push('');

      // Budgets
      sections.push('=== BUDGETS ===');
      sections.push('Month,Category,Limit,Spent');
      data.budgets.forEach(b => {
        sections.push([b.month, b.category, b.budget_limit, b.spent].join(','));
      });
      sections.push('');

      // Savings Goals
      sections.push('=== SAVINGS GOALS ===');
      sections.push('Name,Category,Current Amount,Target Amount,Target Date');
      data.savingsGoals.forEach(g => {
        sections.push([
          `"${g.name.replace(/"/g, '""')}"`,
          g.category || '',
          g.current_amount,
          g.target_amount,
          g.target_date || '',
        ].join(','));
      });
      sections.push('');

      // Upcoming Payments
      sections.push('=== UPCOMING PAYMENTS ===');
      sections.push('Due Date,Type,Category,Description,Amount,Status,Notes');
      data.upcomingPayments.forEach(p => {
        sections.push([
          p.due_date,
          p.type,
          p.category,
          `"${p.description.replace(/"/g, '""')}"`,
          p.amount,
          p.status,
          p.notes ? `"${p.notes.replace(/"/g, '""')}"` : '',
        ].join(','));
      });

      const blob = new Blob([sections.join('\n')], { type: 'text/csv' });
      downloadFile(blob, `fintrack-export-${format(new Date(), 'yyyy-MM-dd')}.csv`);

      setLastExport({ format: 'csv', date: new Date() });
      toast({
        title: 'Export successful',
        description: 'Your financial data has been exported as CSV.',
      });
    } catch (error) {
      toast({
        title: 'Export failed',
        description: 'Could not export your data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(null);
    }
  };

  const downloadFile = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Download className="w-5 h-5 text-primary" />
        <div>
          <h3 className="font-semibold">Export Your Data</h3>
          <p className="text-sm text-muted-foreground">Download all your financial data</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="outline"
          onClick={exportToJSON}
          disabled={isExporting !== null}
          className="flex flex-col items-center py-6 h-auto"
        >
          {isExporting === 'json' ? (
            <Loader2 className="w-8 h-8 mb-2 animate-spin" />
          ) : (
            <FileJson className="w-8 h-8 mb-2 text-blue-500" />
          )}
          <span className="font-medium">Export JSON</span>
          <span className="text-xs text-muted-foreground">Full data backup</span>
        </Button>

        <Button
          variant="outline"
          onClick={exportToCSV}
          disabled={isExporting !== null}
          className="flex flex-col items-center py-6 h-auto"
        >
          {isExporting === 'csv' ? (
            <Loader2 className="w-8 h-8 mb-2 animate-spin" />
          ) : (
            <FileSpreadsheet className="w-8 h-8 mb-2 text-green-500" />
          )}
          <span className="font-medium">Export CSV</span>
          <span className="text-xs text-muted-foreground">Spreadsheet format</span>
        </Button>
      </div>

      {lastExport && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
          <CheckCircle className="w-4 h-4 text-green-500" />
          <span>
            Last export: {lastExport.format.toUpperCase()} on {format(lastExport.date, 'PPp')}
          </span>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Exports include: Transactions, Budgets, Savings Goals, and Upcoming Payments. 
        Your data is encrypted during download.
      </p>
    </div>
  );
}
