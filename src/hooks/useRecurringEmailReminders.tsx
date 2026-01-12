import { useEffect, useRef, useCallback } from 'react';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { addDays, addWeeks, addMonths, addYears, format, isWithinInterval, startOfDay } from 'date-fns';
import { CATEGORY_INFO } from '@/types';

const REMINDER_STORAGE_KEY = 'fintrack_recurring_email_reminder_sent';

export function useRecurringEmailReminders() {
  const { session, transactions, currency, user } = useApp();
  const sentTodayRef = useRef(false);

  const getNextDueDate = useCallback((lastDate: Date, frequency: string): Date => {
    switch (frequency) {
      case 'daily':
        return addDays(lastDate, 1);
      case 'weekly':
        return addWeeks(lastDate, 1);
      case 'monthly':
        return addMonths(lastDate, 1);
      case 'yearly':
        return addYears(lastDate, 1);
      default:
        return addMonths(lastDate, 1);
    }
  }, []);

  const checkAndSendReminders = useCallback(async () => {
    if (!session?.user || !user || sentTodayRef.current) return;

    // Check if we've already sent reminders today
    const lastSent = localStorage.getItem(REMINDER_STORAGE_KEY);
    const today = format(new Date(), 'yyyy-MM-dd');
    if (lastSent === today) {
      sentTodayRef.current = true;
      return;
    }

    try {
      // Fetch user profile to check email preference
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('email, name, email_recurring_reminder')
        .eq('user_id', session.user.id)
        .single();

      if (profileError || !profile?.email_recurring_reminder || !profile?.email) {
        return;
      }

      // Find recurring transactions due in next 3 days
      const now = startOfDay(new Date());
      const threeDaysFromNow = addDays(now, 3);

      const recurringTransactions = transactions.filter(t => t.isRecurring && t.recurringFrequency);
      const upcomingPayments: Array<{
        description: string;
        amount: number;
        dueDate: string;
        category: string;
        type: 'income' | 'expense';
      }> = [];

      for (const transaction of recurringTransactions) {
        const transactionDate = startOfDay(new Date(transaction.date));
        let nextDueDate = transactionDate;

        // Calculate next due date that's in the future
        while (nextDueDate <= now) {
          nextDueDate = getNextDueDate(nextDueDate, transaction.recurringFrequency!);
        }

        // Check if next due date is within 3 days
        if (isWithinInterval(nextDueDate, { start: now, end: threeDaysFromNow })) {
          upcomingPayments.push({
            description: transaction.description,
            amount: transaction.amount,
            dueDate: format(nextDueDate, 'MMM d, yyyy'),
            category: CATEGORY_INFO[transaction.category]?.label || transaction.category,
            type: transaction.type,
          });
        }
      }

      if (upcomingPayments.length === 0) {
        localStorage.setItem(REMINDER_STORAGE_KEY, today);
        sentTodayRef.current = true;
        return;
      }

      // Send email reminder
      const response = await supabase.functions.invoke('send-recurring-reminder', {
        body: {
          email: profile.email,
          name: profile.name || 'User',
          transactions: upcomingPayments,
          currency: currency.code,
        },
      });

      if (response.error) {
        console.error('Error sending recurring reminder email:', response.error);
      } else {
        console.log('Recurring reminder email sent successfully');
      }

      localStorage.setItem(REMINDER_STORAGE_KEY, today);
      sentTodayRef.current = true;
    } catch (error) {
      console.error('Error in recurring email reminders:', error);
    }
  }, [session, transactions, currency, user, getNextDueDate]);

  useEffect(() => {
    if (session?.user && transactions.length > 0) {
      // Delay to ensure data is loaded
      const timer = setTimeout(() => {
        checkAndSendReminders();
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [session, transactions, checkAndSendReminders]);

  return null;
}
