import { useEffect, useMemo, useRef } from 'react';
import { useApp } from '@/contexts/AppContext';
import { toast } from '@/hooks/use-toast';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { CATEGORY_INFO } from '@/types';
import { format, startOfMonth, endOfMonth, isWithinInterval, isMonday } from 'date-fns';
import { addNotificationToHistory } from '@/pages/NotificationHistory';
import { supabase } from '@/integrations/supabase/client';

export interface BudgetAlert {
  id: string;
  category: string;
  type: 'warning' | 'exceeded';
  percentage: number;
  spent: number;
  limit: number;
}

const ALERT_STORAGE_KEY = 'budget_alerts_shown';
const WEEKLY_SUMMARY_KEY = 'weekly_summary_shown';

function getAlertStorageKey(date: Date): string {
  return `${ALERT_STORAGE_KEY}_${format(date, 'yyyy-MM-dd')}`;
}

function getWeeklySummaryKey(date: Date): string {
  // Use ISO week number to track weekly summaries
  return `${WEEKLY_SUMMARY_KEY}_${format(date, 'yyyy-ww')}`;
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

function hasShownWeeklySummary(): boolean {
  const key = getWeeklySummaryKey(new Date());
  try {
    return localStorage.getItem(key) === 'true';
  } catch (e) {
    console.error('Error reading weekly summary storage:', e);
  }
  return false;
}

function markWeeklySummaryShown(): void {
  const key = getWeeklySummaryKey(new Date());
  try {
    localStorage.setItem(key, 'true');
    // Clean up old weekly summary keys
    Object.keys(localStorage)
      .filter(k => k.startsWith(WEEKLY_SUMMARY_KEY) && k !== key)
      .forEach(k => localStorage.removeItem(k));
  } catch (e) {
    console.error('Error saving weekly summary storage:', e);
  }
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
  const { budgets, transactions, formatAmount, user, currency } = useApp();
  const { sendBudgetAlert, sendNotification, isEnabled: pushEnabled } = usePushNotifications();
  const alertedBudgets = useRef<Set<string>>(new Set());
  const hasCheckedToday = useRef(false);
  const hasCheckedWeekly = useRef(false);
  const emailSentAlerts = useRef<Set<string>>(new Set());
  
  const currentMonth = format(new Date(), 'yyyy-MM');
  
  // Calculate monthly spending stats
  const monthlyStats = useMemo(() => {
    const monthStart = startOfMonth(new Date());
    const monthEnd = endOfMonth(new Date());
    
    let totalBudget = 0;
    let totalSpent = 0;
    let totalIncome = 0;
    
    budgets
      .filter(b => b.month === currentMonth)
      .forEach(budget => {
        totalBudget += budget.limit;
      });
    
    transactions.forEach(t => {
      const txDate = new Date(t.date);
      if (isWithinInterval(txDate, { start: monthStart, end: monthEnd })) {
        if (t.type === 'expense') {
          totalSpent += t.amount;
        } else if (t.type === 'income') {
          totalIncome += t.amount;
        }
      }
    });
    
    const budgetUsedPercent = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalSpent) / totalIncome) * 100 : 0;
    
    return { totalBudget, totalSpent, totalIncome, budgetUsedPercent, savingsRate };
  }, [budgets, transactions, currentMonth]);
  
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

  // Send email alert for exceeded budget
  const sendBudgetAlertEmail = async (alert: BudgetAlert, categoryLabel: string) => {
    try {
      // Check if user has email alerts enabled
      const { data: profile } = await supabase
        .from('profiles')
        .select('email, name, email_budget_alerts')
        .eq('user_id', user?.id)
        .single();

      if (!profile?.email_budget_alerts || !profile?.email) return;

      await supabase.functions.invoke('send-budget-alert', {
        body: {
          email: profile.email,
          name: profile.name || 'User',
          category: categoryLabel,
          spent: alert.spent,
          limit: alert.limit,
          percentage: alert.percentage,
          currencySymbol: currency.symbol,
        },
      });
      
      console.log('Budget alert email sent for:', categoryLabel);
    } catch (error) {
      console.error('Error sending budget alert email:', error);
    }
  };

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
      
      const title = alert.type === 'exceeded' ? '🚨 Budget Exceeded!' : '⚠️ Budget Warning';
      const message = alert.type === 'exceeded'
        ? `${categoryLabel}: You've spent ${formatAmount(alert.spent)} (${alert.percentage.toFixed(0)}% of ${formatAmount(alert.limit)})`
        : `${categoryLabel}: You're at ${alert.percentage.toFixed(0)}% of your budget (${formatAmount(alert.spent)} of ${formatAmount(alert.limit)})`;
      
      // Add to notification history
      addNotificationToHistory({
        type: alert.type,
        category: alert.category,
        title,
        message,
      });
      
      if (alert.type === 'exceeded') {
        toast({
          title,
          description: message,
          variant: 'destructive',
        });
        
        // Send email alert for exceeded budgets
        if (!emailSentAlerts.current.has(alertKey)) {
          emailSentAlerts.current.add(alertKey);
          sendBudgetAlertEmail(alert, categoryLabel);
        }
      } else {
        toast({
          title,
          description: message,
        });
      }

      // Send push notification if enabled
      if (pushEnabled) {
        sendBudgetAlert(categoryLabel, alert.percentage, alert.type === 'exceeded');
      }
    });
  }, [budgetAlerts, formatAmount, pushEnabled, sendBudgetAlert, user, currency]);

  // Weekly budget summary notification - every Monday
  useEffect(() => {
    if (hasCheckedWeekly.current) return;
    hasCheckedWeekly.current = true;

    const today = new Date();
    const isMondayToday = isMonday(today);
    
    // Only show on Mondays and if not already shown this week
    if (!isMondayToday || hasShownWeeklySummary()) {
      return;
    }
    
    markWeeklySummaryShown();
    
    const { totalSpent, totalBudget, budgetUsedPercent, savingsRate, totalIncome } = monthlyStats;
    
    const title = '📊 Weekly Budget Summary';
    let message = '';
    
    if (totalBudget > 0) {
      message = `This month: ${formatAmount(totalSpent)} spent of ${formatAmount(totalBudget)} budget (${budgetUsedPercent.toFixed(0)}% used).`;
      if (savingsRate > 0) {
        message += ` Savings rate: ${savingsRate.toFixed(0)}%`;
      }
    } else {
      message = `This month: ${formatAmount(totalSpent)} spent, ${formatAmount(totalIncome)} earned.`;
    }
    
    // Add to notification history
    addNotificationToHistory({
      type: 'weekly_summary',
      title,
      message,
    });
    
    toast({
      title,
      description: message,
    });
    
    // Send push notification if enabled
    if (pushEnabled) {
      sendNotification(title, { body: message, tag: 'weekly-summary' });
    }
  }, [monthlyStats, formatAmount, pushEnabled, sendNotification]);

  return budgetAlerts;
}
