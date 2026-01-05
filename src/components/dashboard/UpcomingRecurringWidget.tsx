import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '@/contexts/AppContext';
import { Calendar, RefreshCw, ChevronRight } from 'lucide-react';
import { addDays, addWeeks, addMonths, addYears, isWithinInterval, startOfDay, format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { CategoryIcon } from '@/components/icons/CategoryIcon';
import { Category } from '@/types';

export function UpcomingRecurringWidget() {
  const { transactions, formatAmount } = useApp();
  const navigate = useNavigate();

  const upcomingTransactions = useMemo(() => {
    const today = startOfDay(new Date());
    const nextWeek = addDays(today, 7);
    
    const recurringTransactions = transactions.filter(t => t.isRecurring && t.recurringFrequency);
    const upcoming: Array<{
      id: string;
      description: string;
      category: Category;
      amount: number;
      type: 'income' | 'expense';
      dueDate: Date;
      frequency: string;
    }> = [];

    for (const transaction of recurringTransactions) {
      const transactionDate = startOfDay(new Date(transaction.date));
      let nextDueDate = transactionDate;

      // Calculate next due date based on frequency
      while (nextDueDate <= today) {
        switch (transaction.recurringFrequency) {
          case 'daily':
            nextDueDate = addDays(nextDueDate, 1);
            break;
          case 'weekly':
            nextDueDate = addWeeks(nextDueDate, 1);
            break;
          case 'monthly':
            nextDueDate = addMonths(nextDueDate, 1);
            break;
          case 'yearly':
            nextDueDate = addYears(nextDueDate, 1);
            break;
          default:
            nextDueDate = addMonths(nextDueDate, 1);
        }
      }

      // Check if the next due date falls within the next 7 days
      if (isWithinInterval(nextDueDate, { start: today, end: nextWeek })) {
        upcoming.push({
          id: transaction.id,
          description: transaction.description,
          category: transaction.category,
          amount: transaction.amount,
          type: transaction.type,
          dueDate: nextDueDate,
          frequency: transaction.recurringFrequency!,
        });
      }
    }

    return upcoming.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  }, [transactions]);

  const getFrequencyLabel = (frequency: string) => {
    switch (frequency) {
      case 'daily': return 'Daily';
      case 'weekly': return 'Weekly';
      case 'monthly': return 'Monthly';
      case 'yearly': return 'Yearly';
      default: return frequency;
    }
  };

  if (upcomingTransactions.length === 0) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-4"
    >
      <div 
        className="flex items-center justify-between mb-4 cursor-pointer"
        onClick={() => navigate('/recurring')}
      >
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold">Upcoming (7 days)</h3>
        </div>
        <ChevronRight className="w-5 h-5 text-muted-foreground" />
      </div>

      <div className="space-y-3">
        {upcomingTransactions.slice(0, 4).map((item) => {
          return (
            <div
              key={`${item.id}-${item.dueDate.toISOString()}`}
              className="flex items-center justify-between p-3 rounded-xl bg-white/5"
            >
              <div className="flex items-center gap-3">
              <CategoryIcon 
                category={item.category}
                showBackground
              />
                <div>
                  <p className="font-medium text-sm">{item.description}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <RefreshCw className="w-3 h-3" />
                    <span>{getFrequencyLabel(item.frequency)}</span>
                    <span>•</span>
                    <span>{format(item.dueDate, 'MMM d')}</span>
                  </div>
                </div>
              </div>
              <p className={`font-semibold text-sm ${item.type === 'income' ? 'text-income' : 'text-expense'}`}>
                {item.type === 'income' ? '+' : '-'}{formatAmount(item.amount)}
              </p>
            </div>
          );
        })}
      </div>

      {upcomingTransactions.length > 4 && (
        <button
          onClick={() => navigate('/recurring')}
          className="w-full mt-3 py-2 text-center text-sm text-primary hover:underline"
        >
          View all {upcomingTransactions.length} upcoming
        </button>
      )}
    </motion.div>
  );
}
