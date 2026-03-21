import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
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
  'hsl(45, 93%, 47%)',  // gold
  'hsl(300, 60%, 50%)', // magenta
  'hsl(190, 70%, 45%)', // sky
  'hsl(15, 85%, 55%)',  // coral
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
      const label = (CATEGORY_INFO[t.category] || CATEGORY_INFO.other).label;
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
      <h3 className="font-display font-semibold mb-4 text-foreground">Category Breakdown</h3>
      
      {/* Pie Chart with external labels for mobile visibility */}
      <div className="h-56 sm:h-64 relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData.data}
              cx="50%"
              cy="50%"
              innerRadius={35}
              outerRadius={55}
              paddingAngle={2}
              dataKey="value"
              label={false}
              labelLine={false}
            >
              {chartData.data.map((_, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={COLORS[index % COLORS.length]}
                  className="transition-opacity hover:opacity-80 cursor-pointer"
                  stroke="hsl(var(--background))"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip 
              formatter={(value: number) => [formatAmount(value), 'Amount']}
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))', 
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                fontSize: '14px'
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        
        {/* Center text */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="text-sm font-bold text-foreground">{formatAmount(chartData.total)}</p>
          </div>
        </div>
      </div>

      {/* Legend - All categories in 2-column grid with clear visibility */}
      <div className="mt-4 max-h-64 overflow-y-auto">
        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
          {chartData.data.map((item, index) => (
            <div key={item.name} className="flex items-center gap-2 py-1">
              <div 
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              <div className="flex-1 min-w-0 flex items-center justify-between gap-1">
                <span 
                  className="truncate text-foreground text-[13px] sm:text-sm font-medium" 
                  title={item.name}
                >
                  {item.name}
                </span>
                <span className="font-bold shrink-0 tabular-nums text-[13px] sm:text-sm text-foreground">
                  {((item.value / chartData.total) * 100).toFixed(0)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
