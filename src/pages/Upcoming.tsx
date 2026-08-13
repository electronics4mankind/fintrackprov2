import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CalendarClock, 
  Plus, 
  Edit, 
  Trash2, 
  ArrowLeft,
  Check,
  Clock,
  ArrowDownLeft,
  ArrowUpRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/components/layout/AppLayout';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { goBackToMore } from '@/lib/navigation';
import { format, isPast, isToday } from 'date-fns';
import { CATEGORY_INFO, Category } from '@/types';
import { CategoryIcon } from '@/components/icons/CategoryIcon';
import { getCategoryLabel, getCategoryInfo } from '@/lib/categoryResolver';
import { RouteSeo } from '@/components/Seo';

interface UpcomingPayment {
  id: string;
  type: 'income' | 'expense';
  category: Category;
  description: string;
  amount: number;
  due_date: string;
  status: 'pending' | 'completed';
  notes: string | null;
}

const incomeCategories: Category[] = ['salary', 'freelance', 'investment', 'gift', 'borrowed', 'other'];
const expenseCategories: Category[] = [
  'food', 'transport', 'local_travel', 'utilities', 'entertainment', 'shopping', 
  'health', 'education', 'rent', 'insurance', 'savings', 'credit_card_emi', 
  'home_loan_emi', 'personal_loan_emi', 'other'
];

export default function Upcoming() {
  const { session, formatAmount, addTransaction } = useApp();
  const navigate = useNavigate();
  const [payments, setPayments] = useState<UpcomingPayment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState<UpcomingPayment | null>(null);
  const [activeTab, setActiveTab] = useState<'expense' | 'income'>('expense');
  const [formData, setFormData] = useState({
    type: 'expense' as 'income' | 'expense',
    category: '' as Category | '',
    description: '',
    amount: '',
    due_date: '',
    notes: '',
  });

  useEffect(() => {
    if (session?.user) {
      loadPayments();
    }
  }, [session]);

  const loadPayments = async () => {
    if (!session?.user) return;
    setIsLoading(true);

    const { data, error } = await supabase
      .from('upcoming_payments')
      .select('*')
      .eq('user_id', session.user.id)
      .order('due_date', { ascending: true });

    if (data && !error) {
      setPayments(data as UpcomingPayment[]);
    }
    setIsLoading(false);
  };

  const handleOpenModal = (payment?: UpcomingPayment) => {
    if (payment) {
      setEditingPayment(payment);
      setFormData({
        type: payment.type,
        category: payment.category,
        description: payment.description,
        amount: payment.amount.toString(),
        due_date: payment.due_date,
        notes: payment.notes || '',
      });
    } else {
      setEditingPayment(null);
      setFormData({
        type: activeTab,
        category: '',
        description: '',
        amount: '',
        due_date: '',
        notes: '',
      });
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!session?.user || !formData.category || !formData.description || !formData.amount || !formData.due_date) {
      toast({ title: 'Missing fields', description: 'Please fill all required fields.', variant: 'destructive' });
      return;
    }

    const paymentData = {
      type: formData.type,
      category: formData.category,
      description: formData.description,
      amount: parseFloat(formData.amount),
      due_date: formData.due_date,
      notes: formData.notes || null,
    };

    if (editingPayment) {
      const { error } = await supabase
        .from('upcoming_payments')
        .update(paymentData)
        .eq('id', editingPayment.id);

      if (!error) {
        toast({ title: 'Payment updated', description: 'Your planned payment has been updated.' });
      }
    } else {
      const { error } = await supabase
        .from('upcoming_payments')
        .insert({ ...paymentData, user_id: session.user.id });

      if (!error) {
        toast({ title: 'Payment planned', description: 'Your payment has been scheduled.' });
      }
    }

    setShowModal(false);
    loadPayments();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from('upcoming_payments')
      .delete()
      .eq('id', id);

    if (!error) {
      toast({ title: 'Payment removed', description: 'Planned payment has been deleted.' });
      loadPayments();
    }
  };

  const handleToggleStatus = async (payment: UpcomingPayment) => {
    const newStatus = payment.status === 'pending' ? 'completed' : 'pending';
    
    // If marking as completed, also add to transactions
    if (newStatus === 'completed') {
      await addTransaction({
        type: payment.type,
        amount: payment.amount,
        category: payment.category,
        description: payment.description,
        remarks: payment.notes || undefined,
        date: new Date(),
      });

      toast({ 
        title: payment.type === 'expense' ? 'Payment marked as Paid' : 'Income marked as Received',
        description: `Added to your ${payment.type === 'expense' ? 'expenses' : 'income'}.`,
      });
    } else {
      toast({ 
        title: 'Status reverted',
        description: 'Payment marked as pending again.',
      });
    }

    const { error } = await supabase
      .from('upcoming_payments')
      .update({ status: newStatus })
      .eq('id', payment.id);

    if (!error) {
      loadPayments();
    }
  };

  const getStatusLabel = (payment: UpcomingPayment) => {
    if (payment.status === 'completed') {
      return payment.type === 'expense' ? 'Paid' : 'Received';
    }
    return payment.type === 'expense' ? 'To be paid' : 'Not Received';
  };

  const filteredPayments = payments.filter(p => p.type === activeTab);

  const getDueDateStatus = (dueDate: string) => {
    const date = new Date(dueDate);
    if (isPast(date) && !isToday(date)) return 'overdue';
    if (isToday(date)) return 'today';
    return 'upcoming';
  };

  return (
    <AppLayout>
      <RouteSeo path="/upcoming" />
      <div className="px-4 pt-6 pb-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => goBackToMore(navigate)} className="shrink-0">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-display font-bold">Upcoming</h1>
              <p className="text-muted-foreground text-sm">Plan your payments & income</p>
            </div>
          </div>
          <Button onClick={() => handleOpenModal()} size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Add
          </Button>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'expense' | 'income')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="expense" className="flex items-center gap-2">
              <ArrowUpRight className="w-4 h-4" />
              Expenses
            </TabsTrigger>
            <TabsTrigger value="income" className="flex items-center gap-2">
              <ArrowDownLeft className="w-4 h-4" />
              Income
            </TabsTrigger>
          </TabsList>

          <TabsContent value="expense" className="mt-4">
            <PaymentsList 
              payments={filteredPayments}
              isLoading={isLoading}
              formatAmount={formatAmount}
              onEdit={handleOpenModal}
              onDelete={handleDelete}
              onToggleStatus={handleToggleStatus}
              getStatusLabel={getStatusLabel}
              getDueDateStatus={getDueDateStatus}
              type="expense"
            />
          </TabsContent>

          <TabsContent value="income" className="mt-4">
            <PaymentsList 
              payments={filteredPayments}
              isLoading={isLoading}
              formatAmount={formatAmount}
              onEdit={handleOpenModal}
              onDelete={handleDelete}
              onToggleStatus={handleToggleStatus}
              getStatusLabel={getStatusLabel}
              getDueDateStatus={getDueDateStatus}
              type="income"
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Payment Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="bg-card border-white/10">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editingPayment ? 'Edit Payment' : 'Plan New Payment'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select 
                value={formData.type} 
                onValueChange={(v) => setFormData({ ...formData, type: v as 'income' | 'expense', category: '' })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="expense">Expense</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Category</Label>
              <Select 
                value={formData.category} 
                onValueChange={(v) => setFormData({ ...formData, category: v as Category })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {(formData.type === 'income' ? incomeCategories : expenseCategories).map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      <div className="flex items-center gap-2">
                        <CategoryIcon category={cat} size="sm" />
                        <span>{getCategoryLabel(cat)}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="e.g., Monthly Rent, Salary"
              />
            </div>

            <div className="space-y-2">
              <Label>Amount</Label>
              <Input
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                placeholder="0.00"
              />
            </div>

            <div className="space-y-2">
              <Label>Due Date</Label>
              <Input
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Additional details..."
                rows={2}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setShowModal(false)} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleSave} className="flex-1">
                {editingPayment ? 'Update' : 'Save'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

interface PaymentsListProps {
  payments: UpcomingPayment[];
  isLoading: boolean;
  formatAmount: (amount: number) => string;
  onEdit: (payment: UpcomingPayment) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (payment: UpcomingPayment) => void;
  getStatusLabel: (payment: UpcomingPayment) => string;
  getDueDateStatus: (dueDate: string) => string;
  type: 'expense' | 'income';
}

function PaymentsList({ 
  payments, 
  isLoading, 
  formatAmount, 
  onEdit, 
  onDelete, 
  onToggleStatus, 
  getStatusLabel,
  getDueDateStatus,
  type 
}: PaymentsListProps) {
  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (payments.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-8 text-center"
      >
        <CalendarClock className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
        <p className="font-semibold mb-1">
          No {type === 'expense' ? 'expenses' : 'income'} planned
        </p>
        <p className="text-sm text-muted-foreground">
          Add upcoming {type === 'expense' ? 'payments' : 'income'} to track them
        </p>
      </motion.div>
    );
  }

  return (
    <div className="space-y-3">
      <AnimatePresence mode="popLayout">
        {payments.map((payment, index) => {
          const dueDateStatus = getDueDateStatus(payment.due_date);
          const isCompleted = payment.status === 'completed';
          const categoryInfo = getCategoryInfo(payment.category);

          return (
            <motion.div
              key={payment.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: index * 0.05 }}
              className={`glass-card p-4 ${isCompleted ? 'opacity-60' : ''}`}
            >
              <div className="flex items-start gap-3">
                {/* Category Icon */}
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  type === 'expense' ? 'bg-destructive/10' : 'bg-primary/10'
                }`}>
                  <CategoryIcon category={payment.category} size="sm" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className={`font-semibold ${isCompleted ? 'line-through' : ''}`}>
                        {payment.description}
                      </p>
                      <p className="text-xs text-muted-foreground">{categoryInfo.label}</p>
                    </div>
                    <p className={`font-bold ${type === 'expense' ? 'text-destructive' : 'text-primary'}`}>
                      {type === 'expense' ? '-' : '+'}{formatAmount(payment.amount)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 mt-2">
                    <span className={`text-xs flex items-center gap-1 ${
                      dueDateStatus === 'overdue' ? 'text-destructive' :
                      dueDateStatus === 'today' ? 'text-warning' : 'text-muted-foreground'
                    }`}>
                      <Clock className="w-3 h-3" />
                      {format(new Date(payment.due_date), 'MMM d, yyyy')}
                      {dueDateStatus === 'overdue' && ' (Overdue)'}
                      {dueDateStatus === 'today' && ' (Today)'}
                    </span>
                  </div>

                  {payment.notes && (
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      {payment.notes}
                    </p>
                  )}

                  {/* Actions */}
                  <div className="flex items-center justify-between mt-3">
                    <button
                      onClick={() => onToggleStatus(payment)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                        isCompleted 
                          ? 'bg-primary/20 text-primary' 
                          : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                      }`}
                    >
                      {isCompleted && <Check className="w-3 h-3" />}
                      {getStatusLabel(payment)}
                    </button>

                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => onEdit(payment)}
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => onDelete(payment.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}