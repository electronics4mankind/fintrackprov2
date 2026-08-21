import { useState, useEffect, useSyncExternalStore } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { CategoryIcon } from '@/components/icons/CategoryIcon';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { Category, CATEGORY_INFO, TransactionType, Transaction } from '@/types';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { CalendarIcon, Plus, TrendingDown, TrendingUp, Save, Trash2, Tag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import {
  getAllCustomCategories,
  subscribeCustomCategories,
  getCategoryInfo,
} from '@/lib/categoryResolver';
import { onBeforeReload } from '@/lib/reloadState';

const DRAFT_KEY = 'app:txn-modal-draft';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  transaction?: Transaction; // If provided, we're editing
}

export function TransactionModal({ open, onClose, transaction }: TransactionModalProps) {
  const { addTransaction, updateTransaction, deleteTransaction, currency } = useApp();
  const isEditing = !!transaction;
  
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>('other');
  const [description, setDescription] = useState('');
  const [remarks, setRemarks] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [creditFrom, setCreditFrom] = useState('');
  const [debitTo, setDebitTo] = useState('');
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [accountNames, setAccountNames] = useState<string[]>([]);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  // Load "Other Accounts" bank names as quick suggestions for Credit From / Debit To
  useEffect(() => {
    let active = true;
    if (!open) return;
    (async () => {
      const { data } = await supabase
        .from('other_accounts')
        .select('bank_name')
        .order('bank_name');
      if (active && data) setAccountNames([...new Set(data.map((r: any) => r.bank_name))]);
    })();
    return () => { active = false; };
  }, [open]);

  // Reactive custom categories (updated by AppContext / Manager page)
  const customCats = useSyncExternalStore(
    subscribeCustomCategories,
    getAllCustomCategories,
    getAllCustomCategories,
  );
  // Debug: verify the snapshot ref is stable across renders.
  // Enable with `localStorage.setItem('debug_categories','1')` and reload.
  if (typeof window !== 'undefined') {
    try {
      if (localStorage.getItem('debug_categories') === '1') {
        // eslint-disable-next-line no-console
        console.log('[TransactionModal] render — customCats snapshot', {
          ref: customCats,
          length: customCats.length,
        });
      }
    } catch {}
  }
  const customIncome = customCats.filter((c) => c.type === 'income').map((c) => `c_${c.id}`);
  const customExpense = customCats.filter((c) => c.type === 'expense').map((c) => `c_${c.id}`);

  const incomeGroups: { label: string; items: string[] }[] = [
    { label: 'Income', items: ['salary', 'consultancy', 'freelance', 'investment', 'gift', 'borrowed', 'other'] },
    ...(customIncome.length ? [{ label: 'My Categories', items: customIncome }] : []),
  ];
  const expenseGroups: { label: string; items: string[] }[] = [
    { label: 'Needs', items: ['food', 'groceries', 'rent', 'local_travel', 'transport', 'utilities', 'health', 'health_insurance', 'health_insurance_emi', 'life_insurance', 'insurance', 'education', 'other'] },
    { label: 'Wants', items: ['entertainment', 'shopping', 'clothing', 'outing', 'books', 'gadgets_emi', 'other'] },
    { label: 'Investment', items: ['sip_emi', 'fd', 'fd_emi', 'ppf', 'ppf_emi', 'savings', 'other'] },
    { label: 'Loans / EMI', items: ['credit_card_emi', 'home_loan_emi', 'personal_loan_emi'] },
    ...(customExpense.length ? [{ label: 'My Categories', items: customExpense }] : []),
  ];

  const groups = type === 'income' ? incomeGroups : expenseGroups;

  // Populate form when editing, or restore an unsaved draft after reload
  useEffect(() => {
    if (transaction) {
      setType(transaction.type);
      setAmount(transaction.amount.toString());
      setCategory(transaction.category);
      setDescription(transaction.description);
      setRemarks(transaction.remarks || '');
      setDate(new Date(transaction.date));
      setCreditFrom(transaction.creditFrom || '');
      setDebitTo(transaction.debitTo || '');
      setIsRecurring(transaction.isRecurring || false);
      setRecurringFrequency(transaction.recurringFrequency || 'monthly');
    } else if (open) {
      try {
        const raw = sessionStorage.getItem(DRAFT_KEY);
        if (raw) {
          const d = JSON.parse(raw);
          setType(d.type ?? 'expense');
          setAmount(d.amount ?? '');
          setCategory(d.category ?? 'other');
          setDescription(d.description ?? '');
          setRemarks(d.remarks ?? '');
          setDate(d.date ? new Date(d.date) : new Date());
          setCreditFrom(d.creditFrom ?? '');
          setDebitTo(d.debitTo ?? '');
          setIsRecurring(!!d.isRecurring);
          setRecurringFrequency(d.recurringFrequency ?? 'monthly');
          sessionStorage.removeItem(DRAFT_KEY);
        } else {
          resetForm();
        }
      } catch {
        resetForm();
      }
    } else {
      resetForm();
    }
  }, [transaction, open]);

  // Persist a draft snapshot before reloads (ErrorBoundary or build update)
  useEffect(() => {
    if (!open || isEditing) return;
    return onBeforeReload(() => {
      try {
        sessionStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({
            type, amount, category, description, remarks,
            date: date.toISOString(), creditFrom, debitTo,
            isRecurring, recurringFrequency,
          }),
        );
      } catch {}
    });
  }, [open, isEditing, type, amount, category, description, remarks, date, creditFrom, debitTo, isRecurring, recurringFrequency]);

  const resetForm = () => {
    setType('expense');
    setAmount('');
    setCategory('other');
    setDescription('');
    setRemarks('');
    setDate(new Date());
    setCreditFrom('');
    setDebitTo('');
    setIsRecurring(false);
    setRecurringFrequency('monthly');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (!amount || parseFloat(amount) <= 0) {
      toast({
        title: 'Invalid amount',
        description: 'Please enter a valid amount.',
        variant: 'destructive',
      });
      setIsSubmitting(false);
      return;
    }

    const transactionData = {
      type,
      amount: parseFloat(amount),
      category: category as Category,
      description,
      remarks: remarks || undefined,
      date,
      creditFrom: type === 'income' ? creditFrom || undefined : undefined,
      debitTo: type === 'expense' ? debitTo || undefined : undefined,
      isRecurring,
      recurringFrequency: isRecurring ? recurringFrequency : undefined,
    };

    try {
      if (isEditing && transaction) {
        await updateTransaction(transaction.id, transactionData);
        toast({
          title: 'Transaction updated',
          description: 'Your transaction has been updated successfully.',
        });
      } else {
        await addTransaction(transactionData);
        toast({
          title: 'Transaction added',
          description: `Your ${type} has been recorded successfully.`,
        });
      }
      resetForm();
      onClose();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!transaction) return;
    
    setIsSubmitting(true);
    try {
      await deleteTransaction(transaction.id);
      toast({
        title: 'Transaction deleted',
        description: 'The transaction has been removed.',
      });
      onClose();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete transaction.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-card border-white/10 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            {isEditing ? 'Edit Transaction' : 'Add Transaction'}
          </DialogTitle>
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
            <div className="flex items-center justify-between">
              <Label>Category</Label>
              <button
                type="button"
                onClick={() => { onClose(); navigate('/categories'); }}
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                <Tag className="w-3 h-3" /> Manage
              </button>
            </div>
            <Select value={category} onValueChange={(v) => setCategory(v)}>
              <SelectTrigger className="bg-white/5 border-white/10">
                <SelectValue>
                  <div className="flex items-center gap-2">
                    <CategoryIcon category={(category.startsWith('c_') ? 'other' : category) as Category} size="sm" />
                    <span>{getCategoryInfo(category).label}</span>
                  </div>
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="bg-card border-white/10">
                {groups.map((group) => (
                  <SelectGroup key={group.label}>
                    <SelectLabel className="text-xs uppercase tracking-wider text-primary/80">{group.label}</SelectLabel>
                    {group.items.map((cat) => (
                      <SelectItem key={`${group.label}-${cat}`} value={cat}>
                        <div className="flex items-center gap-2">
                          <CategoryIcon category={(cat.startsWith('c_') ? 'other' : cat) as Category} size="sm" />
                          <span>{getCategoryInfo(cat).label}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectGroup>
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

          {/* Credit From / Debit To with Person Name for Borrowed */}
          <div className="space-y-2">
            <Label>
              {type === 'income' 
                ? (category === 'borrowed' ? 'Borrowed From (Person Name)' : 'Credit From')
                : 'Debit To'
              }
            </Label>
            <Input
              placeholder={
                type === 'income' 
                  ? (category === 'borrowed' ? 'Enter person name' : 'Source of income')
                  : 'Where did you spend?'
              }
              value={type === 'income' ? creditFrom : debitTo}
              onChange={(e) => type === 'income' ? setCreditFrom(e.target.value) : setDebitTo(e.target.value)}
              className="bg-white/5 border-white/10"
              list="other-account-names"
            />
            {accountNames.length > 0 && (
              <datalist id="other-account-names">
                {accountNames.map((n) => <option key={n} value={n} />)}
              </datalist>
            )}
          </div>

          {/* Date */}
          <div className="space-y-2">
            <Label>Date & Time</Label>
            <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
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
                  onSelect={(d) => {
                    if (d) setDate(d);
                    setDatePickerOpen(false);
                  }}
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

          {/* Actions */}
          <div className="flex gap-3">
            {isEditing && (
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
                disabled={isSubmitting}
                className="flex-1"
              >
                <Trash2 className="mr-2 w-4 h-4" />
                Delete
              </Button>
            )}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-primary hover:bg-primary/90 font-semibold"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
              ) : (
                <>
                  {isEditing ? <Save className="mr-2 w-4 h-4" /> : <Plus className="mr-2 w-4 h-4" />}
                  {isEditing ? 'Save Changes' : 'Add Transaction'}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
