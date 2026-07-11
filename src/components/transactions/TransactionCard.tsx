import { Transaction, Category } from '@/types';
import { CategoryIcon } from '@/components/icons/CategoryIcon';
import { useApp } from '@/contexts/AppContext';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import { motion } from 'framer-motion';
import { getCategoryInfo } from '@/lib/categoryResolver';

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
  const categoryInfo = getCategoryInfo(transaction.category);
  const iconCat = (typeof transaction.category === 'string' && transaction.category.startsWith('c_'))
    ? ('other' as Category)
    : (transaction.category as Category);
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

      <CategoryIcon category={iconCat} showBackground size="lg" />

      <div className="flex-1 min-w-0">
        <p className="font-medium truncate text-sm sm:text-base">{transaction.description}</p>
        <div className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-muted-foreground flex-wrap">
          <span className="truncate max-w-[80px] sm:max-w-none">{categoryInfo.label}</span>
          <span className="hidden xs:inline">•</span>
          <span className="text-[10px] sm:text-sm">{format(new Date(transaction.date), 'MMM d, h:mm a')}</span>
        </div>
        {(transaction.creditFrom || transaction.debitTo) && (
          <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1 truncate">
            {isIncome ? `From: ${transaction.creditFrom}` : `To: ${transaction.debitTo}`}
          </p>
        )}
      </div>

      <div className="text-right shrink-0">
        <p className={cn(
          'font-semibold text-base sm:text-lg',
          isIncome ? 'text-income' : 'text-expense'
        )}>
          {isIncome ? '+' : '-'}{formatAmount(transaction.amount)}
        </p>
        {transaction.isRecurring && (
          <span className="text-[10px] sm:text-xs bg-primary/20 text-primary px-1.5 sm:px-2 py-0.5 rounded-full">
            Recurring
          </span>
        )}
      </div>
    </motion.div>
  );
}
