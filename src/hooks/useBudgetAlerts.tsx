import { useEffect, useMemo, useRef } from 'react';
import { useApp } from '@/contexts/AppContext';
import { toast } from '@/hooks/use-toast';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { CATEGORY_INFO } from '@/types';
import { format, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';

export interface BudgetAlert {
  id: string;
  category: string;
  type: 'warning' | 'exceeded';
  percentage: number;
  spent: number;
  limit: number;
}

export function useBudgetAlerts() {
  const { budgets, transactions, formatAmount } = useApp();
  const { sendBudgetAlert, isEnabled: pushEnabled } = usePushNotifications();
  const alertedBudgets = useRef<Set<string>>(new Set());
  
  const currentMonth = format(new Date(), 'yyyy-MM');
  
  const budgetAlerts = useMemo(() => {
    const monthStart = startOfMonth(new Date());
    const monthEnd = endOfMonth(new Date());
    const alerts: BudgetAlert[] = [];

    budgets
      .filter(b => b.month === currentMonth)
      .forEach(budget => {
        const spent = transactions
          .filter(t => 
            t.type === 'expense' &&
            t.category === budget.category &&
            isWithinInterval(new Date(t.date), { start: monthStart, end: monthEnd })
          )
          .reduce((sum, t) => sum + t.amount, 0);

        const percentage = (spent / budget.limit) * 100;

        if (percentage > 100) {
          alerts.push({
            id: budget.id,
            category: budget.category,
            type: 'exceeded',
            percentage,
            spent,
            limit: budget.limit,
          });
        } else if (percentage >= 80) {
          alerts.push({
            id: budget.id,
            category: budget.category,
            type: 'warning',
            percentage,
            spent,
            limit: budget.limit,
          });
        }
      });

    return alerts;
  }, [budgets, transactions, currentMonth]);

  // Show toast and push notifications for new alerts
  useEffect(() => {
    budgetAlerts.forEach(alert => {
      const alertKey = `${alert.id}-${alert.type}`;
      
      if (!alertedBudgets.current.has(alertKey)) {
        alertedBudgets.current.add(alertKey);
        
        const categoryLabel = CATEGORY_INFO[alert.category as keyof typeof CATEGORY_INFO]?.label || alert.category;
        
        if (alert.type === 'exceeded') {
          toast({
            title: '🚨 Budget Exceeded!',
            description: `${categoryLabel}: You've spent ${formatAmount(alert.spent)} (${alert.percentage.toFixed(0)}% of ${formatAmount(alert.limit)})`,
            variant: 'destructive',
          });
        } else {
          toast({
            title: '⚠️ Budget Warning',
            description: `${categoryLabel}: You're at ${alert.percentage.toFixed(0)}% of your budget (${formatAmount(alert.spent)} of ${formatAmount(alert.limit)})`,
          });
        }

        // Send push notification if enabled
        if (pushEnabled) {
          sendBudgetAlert(categoryLabel, alert.percentage, alert.type === 'exceeded');
        }
      }
    });
  }, [budgetAlerts, formatAmount, pushEnabled, sendBudgetAlert]);

  return budgetAlerts;
}
