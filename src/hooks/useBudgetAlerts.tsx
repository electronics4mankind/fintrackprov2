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

const ALERT_STORAGE_KEY = 'budget_alerts_shown';

function getAlertStorageKey(date: Date): string {
  return `${ALERT_STORAGE_KEY}_${format(date, 'yyyy-MM-dd')}`;
}

function getShownAlertsToday(): Set<string> {
  const key = getAlertStorageKey(new Date());
  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      return new Set(JSON.parse(stored));
    }
  } catch (e) {
    console.error('Error reading alert storage:', e);
  }
  return new Set();
}

function markAlertShown(alertKey: string): void {
  const key = getAlertStorageKey(new Date());
  const shown = getShownAlertsToday();
  shown.add(alertKey);
  try {
    localStorage.setItem(key, JSON.stringify([...shown]));
    // Clean up old entries (keep only today's)
    Object.keys(localStorage)
      .filter(k => k.startsWith(ALERT_STORAGE_KEY) && k !== key)
      .forEach(k => localStorage.removeItem(k));
  } catch (e) {
    console.error('Error saving alert storage:', e);
  }
}

export function useBudgetAlerts() {
  const { budgets, transactions, formatAmount } = useApp();
  const { sendBudgetAlert, isEnabled: pushEnabled } = usePushNotifications();
  const alertedBudgets = useRef<Set<string>>(new Set());
  const hasCheckedToday = useRef(false);
  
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

  // Show toast and push notifications for new alerts - once per day per category
  useEffect(() => {
    if (hasCheckedToday.current) return;
    hasCheckedToday.current = true;

    const shownToday = getShownAlertsToday();

    budgetAlerts.forEach(alert => {
      const alertKey = `${alert.category}-${alert.type}`;
      
      // Skip if already shown today (persisted) or in this session
      if (shownToday.has(alertKey) || alertedBudgets.current.has(alertKey)) {
        return;
      }

      alertedBudgets.current.add(alertKey);
      markAlertShown(alertKey);
      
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
    });
  }, [budgetAlerts, formatAmount, pushEnabled, sendBudgetAlert]);

  return budgetAlerts;
}
