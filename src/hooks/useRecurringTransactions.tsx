import { useEffect, useRef, useCallback, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Transaction } from '@/types';
import { addDays, addWeeks, addMonths, addYears, isBefore, startOfDay, isEqual, isWithinInterval, format } from 'date-fns';
import { toast } from '@/hooks/use-toast';
import { usePushNotifications } from '@/hooks/usePushNotifications';

export function useRecurringTransactions() {
  const { transactions, addTransaction, session, formatAmount, refreshAllUserData } = useApp();
  const { sendRecurringReminder, isEnabled: pushEnabled } = usePushNotifications();
  const processedRef = useRef<Set<string>>(new Set());
  const notifiedRef = useRef<Set<string>>(new Set());
  const isProcessingRef = useRef(false);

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

  const processRecurringTransactions = useCallback(async () => {
    if (!session?.user || isProcessingRef.current) return;
    
    isProcessingRef.current = true;
    const today = startOfDay(new Date());
    let addedCount = 0;

    const recurringTransactions = transactions.filter(t => t.isRecurring && t.recurringFrequency);

    for (const transaction of recurringTransactions) {
      const transactionDate = startOfDay(new Date(transaction.date));
      let nextDueDate = getNextDueDate(transactionDate, transaction.recurringFrequency!);

      // Process all due dates up to today
      while (isBefore(nextDueDate, today) || isEqual(nextDueDate, today)) {
        const processKey = `${transaction.id}-${nextDueDate.toISOString()}`;
        
        if (!processedRef.current.has(processKey)) {
          // Check if this transaction already exists
          const existingTransaction = transactions.find(t => 
            !t.isRecurring &&
            t.category === transaction.category &&
            t.amount === transaction.amount &&
            t.description === transaction.description &&
            isEqual(startOfDay(new Date(t.date)), nextDueDate)
          );

          if (!existingTransaction) {
            const newTransaction: Omit<Transaction, 'id'> = {
              type: transaction.type,
              amount: transaction.amount,
              category: transaction.category,
              description: transaction.description,
              remarks: `Auto-generated from recurring: ${transaction.description}`,
              date: nextDueDate,
              creditFrom: transaction.creditFrom,
              debitTo: transaction.debitTo,
              isRecurring: false,
            };

            await addTransaction(newTransaction);
            addedCount++;
            processedRef.current.add(processKey);
          } else {
            processedRef.current.add(processKey);
          }
        }

        nextDueDate = getNextDueDate(nextDueDate, transaction.recurringFrequency!);
      }
    }

    if (addedCount > 0) {
      await refreshAllUserData();
      toast({
        title: '🔄 Recurring Transactions Processed',
        description: `${addedCount} recurring transaction${addedCount > 1 ? 's have' : ' has'} been added.`,
      });
    }

    isProcessingRef.current = false;
  }, [transactions, addTransaction, session, getNextDueDate, refreshAllUserData]);

  // Notify about upcoming recurring transactions (next 24 hours)
  useEffect(() => {
    if (!session?.user || !pushEnabled) return;

    const today = startOfDay(new Date());
    const tomorrow = addDays(today, 1);
    
    const recurringTransactions = transactions.filter(t => t.isRecurring && t.recurringFrequency);

    for (const transaction of recurringTransactions) {
      const transactionDate = startOfDay(new Date(transaction.date));
      let nextDueDate = transactionDate;

      // Calculate next due date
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

      // Check if the next due date is within 24 hours
      if (isWithinInterval(nextDueDate, { start: today, end: tomorrow })) {
        const notifyKey = `${transaction.id}-${nextDueDate.toISOString()}`;
        
        if (!notifiedRef.current.has(notifyKey)) {
          notifiedRef.current.add(notifyKey);
          sendRecurringReminder(
            transaction.description,
            formatAmount(transaction.amount),
            format(nextDueDate, 'MMM d')
          );
        }
      }
    }
  }, [transactions, session, pushEnabled, sendRecurringReminder, formatAmount]);

  // Process recurring transactions on mount and when transactions change
  useEffect(() => {
    if (session?.user && transactions.length > 0) {
      // Delay to ensure transactions are loaded
      const timer = setTimeout(() => {
        processRecurringTransactions();
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [session, processRecurringTransactions]);

  return { processRecurringTransactions };
}
