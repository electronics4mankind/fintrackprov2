import { Transaction, CATEGORY_INFO } from '@/types';
import { CategoryIcon } from '@/components/icons/CategoryIcon';
import { useApp } from '@/contexts/AppContext';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import { motion } from 'framer-motion';

interface TransactionCardProps {
  transaction: Transaction;
  onSelect?: (id: string, selected: boolean) => void;
  isSelected?: boolean;
  selectionMode?: boolean;
  onClick?: () => void;
}

export function TransactionCard({ 
  transaction, 
  onSelect, 
  isSelected = false,
  selectionMode = false,
  onClick 
}: TransactionCardProps) {
  const { formatAmount } = useApp();
  const categoryInfo = CATEGORY_INFO[transaction.category];
  const isIncome = transaction.type === 'income';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'glass-card p-4 flex items-center gap-4 cursor-pointer transition-all duration-200',
        isSelected && 'ring-2 ring-primary',
        'hover:bg-white/5'
      )}
      onClick={onClick}
    >
      {selectionMode && (
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelect?.(transaction.id, checked as boolean)}
          onClick={(e) => e.stopPropagation()}
          className="border-white/30"
        />
      )}

      <CategoryIcon category={transaction.category} showBackground size="lg" />

      <div className="flex-1 min-w-0">
        <p className="font-medium truncate">{transaction.description}</p>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>{categoryInfo.label}</span>
          <span>•</span>
          <span>{format(new Date(transaction.date), 'MMM d, h:mm a')}</span>
        </div>
        {(transaction.creditFrom || transaction.debitTo) && (
          <p className="text-xs text-muted-foreground mt-1">
            {isIncome ? `From: ${transaction.creditFrom}` : `To: ${transaction.debitTo}`}
          </p>
        )}
      </div>

      <div className="text-right">
        <p className={cn(
          'font-semibold text-lg',
          isIncome ? 'text-income' : 'text-expense'
        )}>
          {isIncome ? '+' : '-'}{formatAmount(transaction.amount)}
        </p>
        {transaction.isRecurring && (
          <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">
            Recurring
          </span>
        )}
      </div>
    </motion.div>
  );
}
