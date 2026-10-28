import { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { 
  Plus, 
  TrendingUp, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownRight,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { AppLayout } from '@/components/layout/AppLayout';
import { Seo } from '@/components/Seo';
import { TransactionCard } from '@/components/transactions/TransactionCard';
import { TransactionModal } from '@/components/transactions/TransactionModal';
import { SpendingTrendsChart } from '@/components/charts/SpendingTrendsChart';
import { CategoryBreakdownChart } from '@/components/charts/CategoryBreakdownChart';
import { MonthlyComparisonChart } from '@/components/charts/MonthlyComparisonChart';
import { UpcomingRecurringWidget } from '@/components/dashboard/UpcomingRecurringWidget';
import { OtherAccountsWidget } from '@/components/dashboard/OtherAccountsWidget';
import { useBudgetAlerts } from '@/hooks/useBudgetAlerts';
import { useThresholdAlerts } from '@/hooks/useThresholdAlerts';
import { useOtherAccounts } from '@/hooks/useOtherAccounts';
import { startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { Transaction } from '@/types';

export default function Dashboard() {
  const { user, session, transactions, formatAmount, insights, isLoading } = useApp();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>();
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const displayName = user?.name?.trim() || 'User';

  useEffect(() => {
    if (!session?.user) return;
    supabase
      .from('profiles')
      .select('avatar_url')
      .eq('user_id', session.user.id)
      .maybeSingle()
      .then(({ data }) => setAvatarUrl(data?.avatar_url || ''));
  }, [session]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Good Morning!';
    if (hour >= 12 && hour < 17) return 'Good Afternoon!';
    if (hour >= 17 && hour < 21) return 'Good Evening!';
    return 'Good Night!';
  }, []);

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(i);
  }, []);
  
  // Initialize hooks for budget alerts
  useBudgetAlerts();
  // Optional spending-limit / emergency-fund email alerts (opt-in from Settings)
  useThresholdAlerts();

  // Other Accounts balances, synced into the main balance and reports
  const { rows: otherAccountRows, total: otherAccountsTotal, loading: otherAccountsLoading, reload: reloadOtherAccounts } = useOtherAccounts(session?.user?.id);

  // Calculate stats for current month
  const monthlyStats = useMemo(() => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    const monthTransactions = transactions.filter(t => 
      isWithinInterval(new Date(t.date), { start: monthStart, end: monthEnd })
    );

    const income = monthTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const expenses = monthTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const balance = income - expenses;
    const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0;

    return { income, expenses, balance, savingsRate };
  }, [transactions]);

  // Main balance plus every Other Account balance, kept in sync
  const combinedBalance = monthlyStats.balance + otherAccountsTotal;

  // Recent transactions (last 5)
  const recentTransactions = useMemo(() => {
    return [...transactions]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [transactions]);

  const handleTransactionClick = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingTransaction(undefined);
    setShowModal(true);
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <Seo title="Financial Dashboard — FinTrack" description="Your money at a glance: balance, monthly income and expenses, category breakdown and recent transactions in FinTrack." path="/dashboard" noindex />
      <div className="px-4 pt-6 pb-4 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Avatar
              className="w-12 h-12 border-2 border-primary/30 cursor-pointer"
              onClick={() => navigate('/profile')}
            >
              {avatarUrl && <AvatarImage src={avatarUrl} alt={displayName} />}
              <AvatarFallback className="bg-primary/20 text-primary font-display font-bold">
                {displayName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="sr-only">Financial Dashboard — income, expenses and budgets overview</h1>
              <p className="text-2xl font-display font-bold">{greeting}</p>
              <p className="text-lg font-semibold text-muted-foreground">{displayName}</p>
            </div>
          </div>
          <div className="text-right leading-tight">
            <p className="text-[10px] text-muted-foreground tracking-wide uppercase">{format(now, 'EEE, MMM d')}</p>
            <p className="text-xs font-medium text-foreground/80 tabular-nums">{format(now, 'h:mm:ss a')}</p>
          </div>
        </div>

        {/* Balance Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="smoky-glass rainbow-border p-6"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />
          <div className="relative z-10">
            <p className="text-muted-foreground text-sm mb-1">Current Balance</p>
            <h2 className="text-4xl font-display font-bold mb-1">
              {formatAmount(combinedBalance)}
            </h2>
            {!otherAccountsLoading && otherAccountRows.length > 0 && (
              <p className="text-xs text-muted-foreground mb-3">
                Main {formatAmount(monthlyStats.balance)} · Other accounts {formatAmount(otherAccountsTotal)}
              </p>
            )}
            {(!otherAccountsLoading && otherAccountRows.length === 0) && <div className="mb-3" />}
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-income/20 flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4 text-income" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Income</p>
                  <p className="font-semibold text-income">{formatAmount(monthlyStats.income)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-expense/20 flex items-center justify-center">
                  <ArrowDownRight className="w-4 h-4 text-expense" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Expenses</p>
                  <p className="font-semibold text-expense">{formatAmount(monthlyStats.expenses)}</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-4">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="stat-card"
          >
            <div className="flex items-center gap-2 text-muted-foreground">
              <Wallet className="w-4 h-4" />
              <span className="text-sm">This Month</span>
            </div>
            <p className="text-2xl font-display font-bold">{transactions.length}</p>
            <p className="text-xs text-muted-foreground">Transactions</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="stat-card"
          >
            <div className="flex items-center gap-2 text-muted-foreground">
              <TrendingUp className="w-4 h-4" />
              <span className="text-sm">Savings Rate</span>
            </div>
            <p className="text-2xl font-display font-bold">
              {monthlyStats.savingsRate.toFixed(1)}%
            </p>
            <p className="text-xs text-muted-foreground">of income saved</p>
          </motion.div>
        </div>

        {/* Upcoming Recurring Transactions Widget */}
        <UpcomingRecurringWidget />

        {/* Other Accounts panel — balances stay in sync with the main balance */}
        <OtherAccountsWidget rows={otherAccountRows} loading={otherAccountsLoading} reload={reloadOtherAccounts} />

        {/* Spending Trends Chart */}
        <SpendingTrendsChart />

        {/* Monthly Comparison Chart */}
        <MonthlyComparisonChart />

        {/* Category Breakdown Chart */}
        <CategoryBreakdownChart />

        {/* AI Insights Preview */}
        {insights.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card p-4"
          >
            <div 
              className="flex items-center justify-between cursor-pointer"
              onClick={() => navigate('/insights')}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-semibold">{insights[0].title}</p>
                  <p className="text-sm text-muted-foreground line-clamp-1">
                    {insights[0].description}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </div>
          </motion.div>
        )}

        {/* Recent Transactions */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-lg">Recent Transactions</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/reports')}
              className="text-primary"
            >
              See all
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>

          {recentTransactions.length > 0 ? (
            <div className="space-y-3">
              {recentTransactions.map((transaction) => (
                <TransactionCard 
                  key={transaction.id} 
                  transaction={transaction}
                  onClick={() => handleTransactionClick(transaction)}
                />
              ))}
            </div>
          ) : (
            <div className="glass-card p-8 text-center">
              <Wallet className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No transactions yet</p>
              <p className="text-sm text-muted-foreground">Add your first transaction to get started</p>
            </div>
          )}
        </div>

        {/* Floating Add Button */}
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleAddNew}
          aria-label="Add transaction"
          className="fixed bottom-24 right-6 w-14 h-14 rounded-full bg-primary shadow-xl shadow-primary/30 flex items-center justify-center z-40"
        >
          <Plus className="w-7 h-7 text-primary-foreground" />
        </motion.button>
      </div>

      <TransactionModal 
        open={showModal} 
        onClose={() => { setShowModal(false); setEditingTransaction(undefined); }}
        transaction={editingTransaction}
      />
    </AppLayout>
  );
}
