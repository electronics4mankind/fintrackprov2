import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LineChart, Line } from 'recharts';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import { TrendingUp, BarChart2, Download } from 'lucide-react';
import { aggregateTrends, trendsToCSV, downloadCSV, type TrendsViewMode } from '@/lib/spendingTrends';

type ChartType = 'bar' | 'line';

export function SpendingTrendsChart() {
  const { transactions, formatAmount } = useApp();
  const [viewMode, setViewMode] = useState<TrendsViewMode>('weekly');
  const [chartType, setChartType] = useState<ChartType>('bar');

  const chartData = useMemo(
    () => aggregateTrends(transactions, viewMode),
    [transactions, viewMode],
  );

  const handleExportCSV = () => {
    const csv = trendsToCSV(chartData);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCSV(`spending-trends-${viewMode}-${stamp}.csv`, csv);
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-white/10 rounded-lg p-3 shadow-lg">
          <p className="font-medium mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {formatAmount(entry.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-5"
    >
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold">Spending Trends</h3>
        </div>
        <div className="flex gap-2 flex-wrap">
          <div className="flex bg-white/5 rounded-lg p-0.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('weekly')}
              className={viewMode === 'weekly' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}
            >
              Weekly
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('monthly')}
              className={viewMode === 'monthly' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}
            >
              Monthly
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('yearly')}
              className={viewMode === 'yearly' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}
            >
              Yearly
            </Button>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleExportCSV}
            className="text-muted-foreground"
            aria-label={`Export ${viewMode} spending trends as CSV`}
            title="Download CSV"
          >
            <Download className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setChartType(chartType === 'bar' ? 'line' : 'bar')}
            className="text-muted-foreground"
            aria-label="Toggle chart type"
          >
            {chartType === 'bar' ? <TrendingUp className="w-4 h-4" /> : <BarChart2 className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'bar' ? (
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" fontSize={12} />
              <YAxis stroke="rgba(255,255,255,0.5)" fontSize={12} />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar dataKey="income" name="Income" fill="hsl(142, 76%, 36%)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" name="Expense" fill="hsl(0, 84%, 60%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          ) : (
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" fontSize={12} />
              <YAxis stroke="rgba(255,255,255,0.5)" fontSize={12} />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Line type="monotone" dataKey="income" name="Income" stroke="hsl(142, 76%, 36%)" strokeWidth={2} dot={{ fill: 'hsl(142, 76%, 36%)' }} />
              <Line type="monotone" dataKey="expense" name="Expense" stroke="hsl(0, 84%, 60%)" strokeWidth={2} dot={{ fill: 'hsl(0, 84%, 60%)' }} />
              <Line type="monotone" dataKey="net" name="Net" stroke="hsl(217, 91%, 60%)" strokeWidth={2} dot={{ fill: 'hsl(217, 91%, 60%)' }} />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
