import { useEffect, useRef, useCallback } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Transaction } from '@/types';
import { addDays, addWeeks, addMonths, addYears, isBefore, startOfDay, isEqual } from 'date-fns';
import { toast } from '@/hooks/use-toast';

export function useRecurringTransactions() {
  const { transactions, addTransaction, session } = useApp();
  const processedRef = useRef<Set<string>>(new Set());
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
      toast({
        title: '🔄 Recurring Transactions Processed',
        description: `${addedCount} recurring transaction${addedCount > 1 ? 's have' : ' has'} been added.`,
      });
    }

    isProcessingRef.current = false;
  }, [transactions, addTransaction, session, getNextDueDate]);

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
