import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { useApp } from '@/contexts/AppContext';
import { CATEGORY_INFO } from '@/types';
import { startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';

const COLORS = [
  'hsl(160, 84%, 39%)', // primary
  'hsl(0, 84%, 60%)',   // expense
  'hsl(217, 91%, 60%)', // blue
  'hsl(38, 92%, 50%)',  // warning
  'hsl(280, 65%, 60%)', // purple
  'hsl(340, 82%, 52%)', // pink
  'hsl(174, 72%, 40%)', // teal
  'hsl(25, 95%, 53%)',  // orange
  'hsl(142, 76%, 36%)', // green
  'hsl(199, 89%, 48%)', // cyan
];

export function CategoryBreakdownChart() {
  const { transactions, formatAmount } = useApp();

  const chartData = useMemo(() => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    // Filter current month expenses
    const monthExpenses = transactions.filter(t => 
      t.type === 'expense' && 
      isWithinInterval(new Date(t.date), { start: monthStart, end: monthEnd })
    );

    // Group by category
    const categoryTotals: Record<string, number> = {};
    monthExpenses.forEach(t => {
      const label = CATEGORY_INFO[t.category].label;
      categoryTotals[label] = (categoryTotals[label] || 0) + t.amount;
    });

    // Convert to chart data and sort by value
    const data = Object.entries(categoryTotals)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    // Calculate total
    const total = data.reduce((sum, item) => sum + item.value, 0);

    return { data, total };
  }, [transactions]);

  if (chartData.data.length === 0) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-4"
    >
      <h3 className="font-display font-semibold mb-4">Category Breakdown</h3>
      
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData.data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={2}
              dataKey="value"
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              labelLine={false}
            >
              {chartData.data.map((_, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={COLORS[index % COLORS.length]}
                  className="transition-opacity hover:opacity-80"
                />
              ))}
            </Pie>
            <Tooltip 
              formatter={(value: number) => [formatAmount(value), 'Amount']}
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))', 
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px'
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-2 mt-4">
        {chartData.data.slice(0, 6).map((item, index) => (
          <div key={item.name} className="flex items-center gap-2 text-sm">
            <div 
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: COLORS[index % COLORS.length] }}
            />
            <span className="truncate text-muted-foreground">{item.name}</span>
            <span className="ml-auto font-medium">{((item.value / chartData.total) * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
