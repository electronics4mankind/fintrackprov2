import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { CategoryIcon } from '@/components/icons/CategoryIcon';
import { useApp } from '@/contexts/AppContext';
import { Category, CATEGORY_INFO, TransactionType } from '@/types';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { CalendarIcon, Plus, TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';

interface AddTransactionModalProps {
  open: boolean;
  onClose: () => void;
}

export function AddTransactionModal({ open, onClose }: AddTransactionModalProps) {
  const { addTransaction, currency } = useApp();
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category>('other');
  const [description, setDescription] = useState('');
  const [remarks, setRemarks] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [creditFrom, setCreditFrom] = useState('');
  const [debitTo, setDebitTo] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');

  const incomeCategories: Category[] = ['salary', 'freelance', 'investment', 'gift', 'other'];
  const expenseCategories: Category[] = ['food', 'transport', 'utilities', 'entertainment', 'shopping', 'health', 'education', 'rent', 'insurance', 'savings', 'other'];

  const categories = type === 'income' ? incomeCategories : expenseCategories;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!amount || parseFloat(amount) <= 0) {
      toast({
        title: 'Invalid amount',
        description: 'Please enter a valid amount.',
        variant: 'destructive',
      });
      return;
    }

    addTransaction({
      type,
      amount: parseFloat(amount),
      category,
      description,
      remarks,
      date,
      creditFrom: type === 'income' ? creditFrom : undefined,
      debitTo: type === 'expense' ? debitTo : undefined,
      isRecurring,
      recurringFrequency: isRecurring ? recurringFrequency : undefined,
    });

    toast({
      title: 'Transaction added',
      description: `Your ${type} has been recorded successfully.`,
    });

    // Reset form
    setAmount('');
    setCategory('other');
    setDescription('');
    setRemarks('');
    setDate(new Date());
    setCreditFrom('');
    setDebitTo('');
    setIsRecurring(false);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-card border-white/10 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Add Transaction</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Type Toggle */}
          <div className="flex gap-2 p-1 bg-white/5 rounded-xl">
            <button
              type="button"
              onClick={() => setType('income')}
              className={cn(
                'flex-1 py-2.5 px-4 rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-2',
                type === 'income'
                  ? 'bg-income text-income-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <TrendingUp className="w-4 h-4" />
              Income
            </button>
            <button
              type="button"
              onClick={() => setType('expense')}
              className={cn(
                'flex-1 py-2.5 px-4 rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-2',
                type === 'expense'
                  ? 'bg-expense text-expense-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <TrendingDown className="w-4 h-4" />
              Expense
            </button>
          </div>

          {/* Amount */}
          <div className="space-y-2">
            <Label>Amount</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                {currency.symbol}
              </span>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="pl-8 text-2xl font-semibold h-14 bg-white/5 border-white/10"
                required
              />
            </div>
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as Category)}>
              <SelectTrigger className="bg-white/5 border-white/10">
                <SelectValue>
                  <div className="flex items-center gap-2">
                    <CategoryIcon category={category} size="sm" />
                    <span>{CATEGORY_INFO[category].label}</span>
                  </div>
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="bg-card border-white/10">
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    <div className="flex items-center gap-2">
                      <CategoryIcon category={cat} size="sm" />
                      <span>{CATEGORY_INFO[cat].label}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label>Description</Label>
            <Input
              placeholder="What was this for?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-white/5 border-white/10"
              required
            />
          </div>

          {/* Credit From / Debit To */}
          <div className="space-y-2">
            <Label>{type === 'income' ? 'Credit From' : 'Debit To'}</Label>
            <Input
              placeholder={type === 'income' ? 'Source of income' : 'Where did you spend?'}
              value={type === 'income' ? creditFrom : debitTo}
              onChange={(e) => type === 'income' ? setCreditFrom(e.target.value) : setDebitTo(e.target.value)}
              className="bg-white/5 border-white/10"
            />
          </div>

          {/* Date */}
          <div className="space-y-2">
            <Label>Date & Time</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start bg-white/5 border-white/10 hover:bg-white/10"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(date, 'PPP p')}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-card border-white/10" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => d && setDate(d)}
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Remarks */}
          <div className="space-y-2">
            <Label>Remarks (Optional)</Label>
            <Textarea
              placeholder="Add any notes..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="bg-white/5 border-white/10 min-h-[80px]"
            />
          </div>

          {/* Recurring */}
          <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
            <div>
              <p className="font-medium">Recurring Transaction</p>
              <p className="text-sm text-muted-foreground">Automatically repeat this transaction</p>
            </div>
            <Switch checked={isRecurring} onCheckedChange={setIsRecurring} />
          </div>

          {isRecurring && (
            <Select value={recurringFrequency} onValueChange={(v) => setRecurringFrequency(v as any)}>
              <SelectTrigger className="bg-white/5 border-white/10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border-white/10">
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
              </SelectContent>
            </Select>
          )}

          {/* Submit */}
          <Button
            type="submit"
            className="w-full h-12 bg-primary hover:bg-primary/90 font-semibold"
          >
            <Plus className="mr-2 w-5 h-5" />
            Add Transaction
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
