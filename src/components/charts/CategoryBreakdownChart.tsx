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
      
      {/* Pie Chart - No labels on chart for clean look */}
      <div className="h-52 sm:h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData.data}
              cx="50%"
              cy="50%"
              innerRadius={45}
              outerRadius={75}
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
      </div>

      {/* Legend - All categories in responsive grid with proper visibility */}
      <div className="mt-4 max-h-56 overflow-y-auto">
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 sm:gap-x-4">
          {chartData.data.map((item, index) => (
            <div key={item.name} className="flex items-center gap-1.5 sm:gap-2 py-1">
              <div 
                className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full shrink-0"
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              <span 
                className="truncate text-foreground text-xs sm:text-sm flex-1 min-w-0 font-medium" 
                title={item.name}
              >
                {item.name}
              </span>
              <span className="font-semibold shrink-0 tabular-nums text-xs sm:text-sm text-foreground">
                {((item.value / chartData.total) * 100).toFixed(0)}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
