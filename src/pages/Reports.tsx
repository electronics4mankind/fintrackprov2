import { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Download, 
  Filter, 
  Search, 
  Calendar, 
  TrendingUp, 
  TrendingDown,
  Trash2,
  SortAsc,
  SortDesc,
  FileJson,
  FileSpreadsheet,
  FileText,
  Wallet,
  AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AppLayout } from '@/components/layout/AppLayout';
import { Seo } from '@/components/Seo';
import { TransactionCard } from '@/components/transactions/TransactionCard';
import { TransactionModal } from '@/components/transactions/TransactionModal';
import { useApp } from '@/contexts/AppContext';
import { TransactionType, Category, CATEGORY_INFO, DateRange, Transaction } from '@/types';
import { format, isWithinInterval, startOfDay, endOfDay, subDays, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';
import { toast } from '@/hooks/use-toast';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { buildComprehensiveReportPdf } from '@/lib/reportPdfExport';
import { buildComprehensiveReportExcel } from '@/lib/reportExcelExport';
import { ReportPreviewDialog } from '@/components/reports/ReportPreviewDialog';
import { formatSafeAmount, formatPeriod } from '@/lib/currencyFormat';
import { buildReportCsv, buildReportJson } from '@/lib/reportCsvBuilder';
import { getCategoryLabel } from '@/lib/categoryResolver';
import { loadReportPrefs, saveReportPrefs, type CsvDelimiter, type DatePreset, type SortField, type SortOrder } from '@/lib/reportPrefs';
import { Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const COLORS = ['#22c55e', '#ef4444', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

export default function Reports() {
  const { transactions, deleteTransactions, formatAmount, currency, user } = useApp();
  const initial = loadReportPrefs();
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TransactionType | 'all'>(initial.typeFilter);
  const [categoryFilter, setCategoryFilter] = useState<Category | 'all'>(initial.categoryFilter as any);
  const [datePreset, setDatePreset] = useState<DatePreset>(initial.datePreset);
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    if (initial.datePreset === 'custom' && initial.customFrom && initial.customTo) {
      return { from: new Date(initial.customFrom), to: new Date(initial.customTo) };
    }
    const now = new Date();
    switch (initial.datePreset) {
      case 'today': return { from: startOfDay(now), to: endOfDay(now) };
      case 'week': return { from: subDays(now, 7), to: now };
      case 'year': return { from: startOfYear(now), to: endOfYear(now) };
      default: return { from: startOfMonth(now), to: endOfMonth(now) };
    }
  });
  const [sortField, setSortField] = useState<SortField>(initial.sortField);
  const [sortOrder, setSortOrder] = useState<SortOrder>(initial.sortOrder);
  const [csvDelimiter, setCsvDelimiter] = useState<CsvDelimiter>(initial.csvDelimiter);
  const [csvBom, setCsvBom] = useState<boolean>(initial.csvBom);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectionMode, setSelectionMode] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>();
  const [showModal, setShowModal] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [bankInfo, setBankInfo] = useState<{ bankName: string | null; branchName: string | null }>({
    bankName: null,
    branchName: null,
  });

  // Bank / branch shown in the PDF header
  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      const { data } = await supabase
        .from('profiles')
        .select('bank_name, branch_name')
        .eq('user_id', session.user.id)
        .maybeSingle();
      if (active && data) setBankInfo({ bankName: data.bank_name, branchName: data.branch_name });
    })();
    return () => { active = false; };
  }, []);

  // Persist prefs on change
  useEffect(() => {
    saveReportPrefs({
      datePreset,
      customFrom: datePreset === 'custom' ? dateRange.from.toISOString() : undefined,
      customTo: datePreset === 'custom' ? dateRange.to.toISOString() : undefined,
      typeFilter,
      categoryFilter: categoryFilter as string,
      sortField,
      sortOrder,
      csvDelimiter,
      csvBom,
    });
  }, [datePreset, dateRange, typeFilter, categoryFilter, sortField, sortOrder, csvDelimiter, csvBom]);


  // Apply date preset
  const handleDatePreset = (preset: DatePreset) => {
    setDatePreset(preset);
    const now = new Date();
    
    switch (preset) {
      case 'today':
        setDateRange({ from: startOfDay(now), to: endOfDay(now) });
        break;
      case 'week':
        setDateRange({ from: subDays(now, 7), to: now });
        break;
      case 'month':
        setDateRange({ from: startOfMonth(now), to: endOfMonth(now) });
        break;
      case 'year':
        setDateRange({ from: startOfYear(now), to: endOfYear(now) });
        break;
    }
  };

  // Filter and sort transactions
  const filteredTransactions = useMemo(() => {
    let result = [...transactions];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(t => 
        t.description.toLowerCase().includes(query) ||
        t.remarks?.toLowerCase().includes(query) ||
        getCategoryLabel(t.category).toLowerCase().includes(query)
      );
    }

    if (typeFilter !== 'all') {
      result = result.filter(t => t.type === typeFilter);
    }

    if (categoryFilter !== 'all') {
      result = result.filter(t => t.category === categoryFilter);
    }

    result = result.filter(t => 
      isWithinInterval(new Date(t.date), {
        start: startOfDay(dateRange.from),
        end: endOfDay(dateRange.to),
      })
    );

    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'date':
          comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
          break;
        case 'amount':
          comparison = a.amount - b.amount;
          break;
        case 'category':
          comparison = getCategoryLabel(a.category).localeCompare(getCategoryLabel(b.category));
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [transactions, searchQuery, typeFilter, categoryFilter, dateRange, sortField, sortOrder]);

  const stats = useMemo(() => {
    const income = filteredTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const expenses = filteredTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    return { income, expenses, balance: income - expenses };
  }, [filteredTransactions]);

  const pieData = useMemo(() => {
    const incomeByCategory: Record<string, number> = {};
    const expenseByCategory: Record<string, number> = {};
    filteredTransactions.forEach(t => {
      const label = getCategoryLabel(t.category);
      if (t.type === 'income') incomeByCategory[label] = (incomeByCategory[label] || 0) + t.amount;
      else expenseByCategory[label] = (expenseByCategory[label] || 0) + t.amount;
    });
    return {
      income: Object.entries(incomeByCategory).map(([name, value]) => ({ name, value })),
      expense: Object.entries(expenseByCategory).map(([name, value]) => ({ name, value })),
    };
  }, [filteredTransactions]);

  // Handle selection
  const handleSelect = (id: string, selected: boolean) => {
    setSelectedIds(prev => 
      selected ? [...prev, id] : prev.filter(i => i !== id)
    );
  };

  // Bulk delete
  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    await deleteTransactions(selectedIds);
    setSelectedIds([]);
    setSelectionMode(false);
    toast({
      title: 'Transactions deleted',
      description: `${selectedIds.length} transactions have been removed.`,
    });
  };

  const isEmpty = filteredTransactions.length === 0;

  // Wraps every export so a failure surfaces as an inline state + toast
  // instead of an unhandled error / broken-looking UI.
  const runExport = async (label: string, fn: () => void | Promise<void>) => {
    if (isEmpty) {
      setExportError(`There are no transactions in the selected range to export as ${label}.`);
      return;
    }
    try {
      setExportError(null);
      await fn();
    } catch (e) {
      const message =
        e instanceof Error && e.message
          ? e.message
          : `Could not generate the ${label} file. Please try again.`;
      setExportError(message);
      toast({ title: `${label} export failed`, description: message, variant: 'destructive' });
    }
  };

  // Export functions — all delegate to shared builders for consistency
  const exportToCSV = () =>
    runExport('CSV', () => {
      const csv = buildReportCsv({
        user: { name: user?.name, email: user?.email },
        currency: { code: currency.code, symbol: currency.symbol },
        dateRange,
        summary: stats,
        transactions: filteredTransactions,
        delimiter: csvDelimiter,
        bom: csvBom,
      });
      downloadFile(csv, `transactions_${format(new Date(), 'yyyy-MM-dd')}.csv`, 'text/csv;charset=utf-8');
    });

  const exportToJSON = () =>
    runExport('JSON', () => {
      const json = buildReportJson({
        user: { name: user?.name, email: user?.email },
        currency: { code: currency.code, symbol: currency.symbol },
        dateRange,
        summary: stats,
        transactions: filteredTransactions,
      });
      downloadFile(json, `transactions_${format(new Date(), 'yyyy-MM-dd')}.json`, 'application/json');
    });

  const exportToPDF = () =>
    runExport('PDF', () => {
      const blob = buildComprehensiveReportPdf({
        user: { name: user?.name, email: user?.email, ...bankInfo },
        currency: { code: currency.code, symbol: currency.symbol },
        dateRange,
        summary: { income: stats.income, expenses: stats.expenses, balance: stats.balance },
        transactions: filteredTransactions,
        formatAmount,
      });
      downloadBlob(blob, `transactions_comprehensive_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    });

  const exportToExcel = () =>
    runExport('Excel', async () => {
      const blob = await buildComprehensiveReportExcel({
        user: { name: user?.name, email: user?.email },
        currency: { code: currency.code, symbol: currency.symbol },
        dateRange,
        summary: { income: stats.income, expenses: stats.expenses, balance: stats.balance },
        transactions: filteredTransactions,
      });
      downloadBlob(blob, `fintrack_report_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
    });



  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast({
      title: 'Export successful',
      description: `Your data has been exported as ${filename}`,
    });
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast({
      title: 'Export successful',
      description: `Your data has been exported as ${filename}`,
    });
  };

  const handleTransactionClick = (transaction: Transaction) => {
    if (selectionMode) return;
    setEditingTransaction(transaction);
    setShowModal(true);
  };

  return (
    <AppLayout>
      <Seo title="Financial Reports & Exports — FinTrack" description="Generate professional financial reports and export your transactions as PDF, Excel, CSV or JSON for any date range." path="/reports" noindex />
      <div className="px-4 pt-6 pb-4 space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg sm:text-2xl font-display font-bold shrink-0">Reports</h1>
          <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectionMode(!selectionMode);
                setSelectedIds([]);
              }}
              className="border-white/10 h-8 px-2 text-xs"
            >
              {selectionMode ? 'Cancel' : 'Select'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-white/10 h-8 px-2 text-xs"
              onClick={() => setShowPreview(true)}
            >
              <Eye className="w-3.5 h-3.5 mr-1" />
              Preview
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="border-white/10 h-8 px-2 text-xs" data-testid="export-trigger">
                  <Download className="w-3.5 h-3.5 mr-1" />
                  Export
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="bg-card border-white/10 max-w-[calc(100vw-2rem)]">
                <DropdownMenuItem onClick={exportToExcel} disabled={isEmpty}>
                  <FileSpreadsheet className="w-4 h-4 mr-2 text-emerald-500" />
                  Export Excel (.xlsx)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportToPDF} disabled={isEmpty}>
                  <FileText className="w-4 h-4 mr-2 text-red-500" />
                  Export PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportToCSV} disabled={isEmpty}>
                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                  Export CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportToJSON} disabled={isEmpty}>
                  <FileJson className="w-4 h-4 mr-2" />
                  Export JSON
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Empty / error states */}
        {isEmpty && (
          <div className="glass-card p-4 flex items-start gap-3" data-testid="reports-empty-state">
            <Filter className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-medium">No transactions in this range</p>
              <p className="text-xs text-muted-foreground break-words">
                Nothing to report for {formatPeriod(dateRange.from, dateRange.to)}. Adjust the date range or filters — exports stay disabled until there is data.
              </p>
            </div>
          </div>
        )}

        {exportError && (
          <div
            className="glass-card p-4 flex items-start gap-3 border border-destructive/40"
            data-testid="reports-export-error"
          >
            <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-destructive">Export failed</p>
              <p className="text-xs text-muted-foreground break-words">{exportError}</p>
            </div>
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setExportError(null)}>
              Dismiss
            </Button>
          </div>
        )}


        {/* Report Info Header — matches PDF/Excel layout */}
        <div className="glass-card p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-6">
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground shrink-0">Account Holder</span>
              <span className="text-sm font-medium truncate">{user?.name || 'N/A'}</span>
            </div>
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground shrink-0">Currency</span>
              <span className="text-sm font-medium">- {currency.code}</span>
            </div>
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground shrink-0">Email</span>
              <span className="text-sm font-medium truncate">{user?.email || 'N/A'}</span>
            </div>
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground shrink-0">Period</span>
              <span className="text-sm font-medium truncate">{formatPeriod(dateRange.from, dateRange.to)}</span>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="glass-card p-3 text-center">
            <TrendingUp className="w-4 h-4 mx-auto text-income mb-1" />
            <p className="text-sm font-semibold text-income">{formatAmount(stats.income)}</p>
            <p className="text-xs text-muted-foreground">Income</p>
          </div>
          <div className="glass-card p-3 text-center">
            <TrendingDown className="w-4 h-4 mx-auto text-expense mb-1" />
            <p className="text-sm font-semibold text-expense">{formatAmount(stats.expenses)}</p>
            <p className="text-xs text-muted-foreground">Expenses</p>
          </div>
          <div className="glass-card p-3 text-center">
            <Wallet className="w-4 h-4 mx-auto text-primary mb-1" />
            <p className={`text-sm font-semibold ${stats.balance >= 0 ? 'text-income' : 'text-expense'}`}>
              {formatAmount(Math.abs(stats.balance))}
            </p>
            <p className="text-xs text-muted-foreground">Balance</p>
          </div>
        </div>

        {/* Pie Charts */}
        {(pieData.income.length > 0 || pieData.expense.length > 0) && (
          <div className="grid grid-cols-2 gap-4">
            {pieData.income.length > 0 && (
              <div className="glass-card p-4">
                <h2 className="text-sm font-medium text-center mb-2 text-income">Income</h2>
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData.income}
                        cx="50%"
                        cy="50%"
                        innerRadius={30}
                        outerRadius={50}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {pieData.income.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => formatAmount(value)}
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
            {pieData.expense.length > 0 && (
              <div className="glass-card p-4">
                <h2 className="text-sm font-medium text-center mb-2 text-expense">Expenses</h2>
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData.expense}
                        cx="50%"
                        cy="50%"
                        innerRadius={30}
                        outerRadius={50}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {pieData.expense.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => formatAmount(value)}
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Search & Filters */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search transactions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-white/5 border-white/10"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2">
            {/* Date Presets */}
            <div className="flex gap-1 p-1 bg-white/5 rounded-lg shrink-0">
              {(['today', 'week', 'month', 'year'] as DatePreset[]).map((preset) => (
                <button
                  key={preset}
                  onClick={() => handleDatePreset(preset)}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    datePreset === preset
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {preset.charAt(0).toUpperCase() + preset.slice(1)}
                </button>
              ))}
            </div>

            {/* Custom Date Range */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="border-white/10 shrink-0">
                  <Calendar className="w-4 h-4 mr-2" />
                  {format(dateRange.from, 'MMM d')} - {format(dateRange.to, 'MMM d')}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-card border-white/10" align="start">
                <CalendarComponent
                  mode="range"
                  selected={{ from: dateRange.from, to: dateRange.to }}
                  onSelect={(range) => {
                    if (range?.from && range?.to) {
                      setDateRange({ from: range.from, to: range.to });
                      setDatePreset('custom');
                    }
                  }}
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex gap-2">
            {/* Type Filter */}
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as any)}>
              <SelectTrigger className="w-32 bg-white/5 border-white/10">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent className="bg-card border-white/10">
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
              </SelectContent>
            </Select>

            {/* Category Filter */}
            <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v as any)}>
              <SelectTrigger className="flex-1 bg-white/5 border-white/10">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent className="bg-card border-white/10">
                <SelectItem value="all">All Categories</SelectItem>
                {Object.entries(CATEGORY_INFO).map(([key, info]) => (
                  <SelectItem key={key} value={key}>
                    {info.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Sort */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Change sort order" className="border-white/10 shrink-0">
                  {sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-card border-white/10">
                <DropdownMenuItem onClick={() => { setSortField('date'); setSortOrder('desc'); }}>
                  Date (Newest)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setSortField('date'); setSortOrder('asc'); }}>
                  Date (Oldest)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setSortField('amount'); setSortOrder('desc'); }}>
                  Amount (High-Low)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setSortField('amount'); setSortOrder('asc'); }}>
                  Amount (Low-High)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setSortField('category'); setSortOrder('asc'); }}>
                  Category (A-Z)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectionMode && selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between p-3 glass-card"
          >
            <span className="text-sm">{selectedIds.length} selected</span>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleBulkDelete}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </Button>
          </motion.div>
        )}

        {/* Transaction List */}
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {filteredTransactions.length} transaction{filteredTransactions.length !== 1 ? 's' : ''}
          </p>
          
          {filteredTransactions.length > 0 ? (
            filteredTransactions.map((transaction) => (
              <TransactionCard
                key={transaction.id}
                transaction={transaction}
                selectionMode={selectionMode}
                isSelected={selectedIds.includes(transaction.id)}
                onSelect={handleSelect}
                onClick={() => handleTransactionClick(transaction)}
              />
            ))
          ) : (
            <div className="glass-card p-8 text-center">
              <Filter className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No transactions found</p>
              <p className="text-sm text-muted-foreground">Try adjusting your filters</p>
            </div>
          )}
        </div>
      </div>

      <TransactionModal 
        open={showModal} 
        onClose={() => { setShowModal(false); setEditingTransaction(undefined); }}
        transaction={editingTransaction}
      />

      <ReportPreviewDialog
        open={showPreview}
        onClose={() => setShowPreview(false)}
        user={{ name: user?.name, email: user?.email, ...bankInfo }}
        currency={{ code: currency.code, symbol: currency.symbol }}
        dateRange={dateRange}
        summary={stats}
        transactions={filteredTransactions}
        csvDelimiter={csvDelimiter}
        csvBom={csvBom}
        onCsvOptionsChange={(o) => {
          if (o.delimiter !== undefined) setCsvDelimiter(o.delimiter);
          if (o.bom !== undefined) setCsvBom(o.bom);
        }}
        onExportPdf={() => { setShowPreview(false); exportToPDF(); }}
        onExportExcel={() => { setShowPreview(false); exportToExcel(); }}
        onExportCsv={() => { setShowPreview(false); exportToCSV(); }}
        onExportJson={() => { setShowPreview(false); exportToJSON(); }}
      />
    </AppLayout>
  );
}
