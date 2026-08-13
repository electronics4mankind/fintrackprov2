import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Repeat, Calendar, Trash2, Edit2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppLayout } from '@/components/layout/AppLayout';
import { CategoryIcon } from '@/components/icons/CategoryIcon';
import { useApp } from '@/contexts/AppContext';
import { CATEGORY_INFO } from '@/types';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';
import { goBackToMore } from '@/lib/navigation';
import { getCategoryLabel, getCategoryInfo } from '@/lib/categoryResolver';
import { RouteSeo } from '@/components/Seo';

export default function Recurring() {
  const { transactions, formatAmount, deleteTransaction } = useApp();
  const navigate = useNavigate();
  
  const recurringTransactions = transactions.filter(t => t.isRecurring);

  const getFrequencyLabel = (frequency?: string) => {
    switch (frequency) {
      case 'daily': return 'Daily';
      case 'weekly': return 'Weekly';
      case 'monthly': return 'Monthly';
      case 'yearly': return 'Yearly';
      default: return 'Monthly';
    }
  };

  return (
    <AppLayout>
      <RouteSeo path="/recurring" />
      <div className="px-4 pt-6 pb-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => goBackToMore(navigate)} className="shrink-0" aria-label="Back to More">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
              <Repeat className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-display font-bold">Recurring</h1>
              <p className="text-muted-foreground text-sm">Automated transactions</p>
            </div>
          </div>
        </div>

        {/* Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 bg-primary/5 border-primary/20"
        >
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">Pro tip:</strong> Set up recurring transactions for regular income (salary) or expenses (rent, subscriptions) to save time.
          </p>
        </motion.div>

        {/* Recurring List */}
        <div className="space-y-3">
          {recurringTransactions.length > 0 ? (
            recurringTransactions.map((transaction, index) => {
              const isIncome = transaction.type === 'income';

              return (
                <motion.div
                  key={transaction.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="glass-card p-4"
                >
                  <div className="flex items-center gap-4">
                    <CategoryIcon category={transaction.category} showBackground size="lg" />
                    
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{transaction.description}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{getCategoryLabel(transaction.category)}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {getFrequencyLabel(transaction.recurringFrequency)}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className={cn(
                        'font-semibold',
                        isIncome ? 'text-income' : 'text-expense'
                      )}>
                        {isIncome ? '+' : '-'}{formatAmount(transaction.amount)}
                      </p>
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete recurring transaction"
                      onClick={() => deleteTransaction(transaction.id)}
                      className="text-muted-foreground hover:text-expense"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </motion.div>
              );
            })
          ) : (
            <div className="glass-card p-8 text-center">
              <Repeat className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No recurring transactions</p>
              <p className="text-sm text-muted-foreground mb-4">
                Mark a transaction as recurring when adding it
              </p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
