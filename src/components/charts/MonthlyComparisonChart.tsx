import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ComposedChart, Line } from 'recharts';
import { useApp } from '@/contexts/AppContext';
import { format, subMonths, startOfMonth, endOfMonth, isWithinInterval, eachMonthOfInterval } from 'date-fns';
import { Button } from '@/components/ui/button';
import { BarChart3 } from 'lucide-react';

type TimeRange = '3m' | '6m' | '9m' | '12m';

export function MonthlyComparisonChart() {
  const { transactions, formatAmount } = useApp();
  const [timeRange, setTimeRange] = useState<TimeRange>('3m');

  const chartData = useMemo(() => {
    const now = new Date();
    const monthsBack = timeRange === '3m' ? 2 : timeRange === '6m' ? 5 : timeRange === '9m' ? 8 : 11;
    
    const months = eachMonthOfInterval({
      start: subMonths(now, monthsBack),
      end: now
    });

    return months.map(monthStart => {
      const monthEnd = endOfMonth(monthStart);
      
      const income = transactions
        .filter(t => t.type === 'income' && isWithinInterval(new Date(t.date), { start: monthStart, end: monthEnd }))
        .reduce((sum, t) => sum + t.amount, 0);
      
      const expense = transactions
        .filter(t => t.type === 'expense' && isWithinInterval(new Date(t.date), { start: monthStart, end: monthEnd }))
        .reduce((sum, t) => sum + t.amount, 0);

      const savings = income - expense;
      const savingsRate = income > 0 ? ((income - expense) / income) * 100 : 0;

      return {
        name: format(monthStart, 'MMM'),
        fullName: format(monthStart, 'MMMM yyyy'),
        income,
        expense,
        savings,
        savingsRate: Math.round(savingsRate),
      };
    });
  }, [transactions, timeRange]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0]?.payload;
      return (
        <div className="bg-card border border-white/10 rounded-lg p-3 shadow-lg">
          <p className="font-medium mb-2">{data?.fullName}</p>
          <div className="space-y-1 text-sm">
            <p className="text-income">Income: {formatAmount(data?.income || 0)}</p>
            <p className="text-expense">Expenses: {formatAmount(data?.expense || 0)}</p>
            <p className="text-primary">Savings: {formatAmount(data?.savings || 0)}</p>
            <p className="text-muted-foreground">Savings Rate: {data?.savingsRate}%</p>
          </div>
        </div>
      );
    }
    return null;
  };

  const totals = useMemo(() => {
    return chartData.reduce((acc, curr) => ({
      income: acc.income + curr.income,
      expense: acc.expense + curr.expense,
      savings: acc.savings + curr.savings,
    }), { income: 0, expense: 0, savings: 0 });
  }, [chartData]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold">Monthly Comparison</h3>
        </div>
        <div className="flex bg-white/5 rounded-lg p-0.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setTimeRange('3m')}
            className={timeRange === '3m' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}
          >
            3M
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setTimeRange('6m')}
            className={timeRange === '6m' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}
          >
            6M
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setTimeRange('12m')}
            className={timeRange === '12m' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}
          >
            12M
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-income/10 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Total Income</p>
          <p className="font-semibold text-income text-sm">{formatAmount(totals.income)}</p>
        </div>
        <div className="bg-expense/10 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Total Expenses</p>
          <p className="font-semibold text-expense text-sm">{formatAmount(totals.expense)}</p>
        </div>
        <div className="bg-primary/10 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Net Savings</p>
          <p className={`font-semibold text-sm ${totals.savings >= 0 ? 'text-income' : 'text-expense'}`}>
            {formatAmount(totals.savings)}
          </p>
        </div>
      </div>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
            <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" fontSize={11} />
            <YAxis yAxisId="left" stroke="rgba(255,255,255,0.5)" fontSize={11} />
            <YAxis yAxisId="right" orientation="right" stroke="rgba(255,255,255,0.3)" fontSize={11} unit="%" />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            <Bar yAxisId="left" dataKey="income" name="Income" fill="hsl(142, 76%, 36%)" radius={[4, 4, 0, 0]} />
            <Bar yAxisId="left" dataKey="expense" name="Expenses" fill="hsl(0, 84%, 60%)" radius={[4, 4, 0, 0]} />
            <Line yAxisId="right" type="monotone" dataKey="savingsRate" name="Savings %" stroke="hsl(217, 91%, 60%)" strokeWidth={2} dot={{ fill: 'hsl(217, 91%, 60%)', r: 3 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
