import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Target, TrendingUp, AlertCircle, Edit2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AppLayout } from '@/components/layout/AppLayout';
import { Seo } from '@/components/Seo';
import { CategoryIcon } from '@/components/icons/CategoryIcon';
import { useApp } from '@/contexts/AppContext';
import { Category, CATEGORY_INFO, Budget } from '@/types';
import { format, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { getCategoryLabel, getCategoryInfo } from '@/lib/categoryResolver';

export default function Budgets() {
  const { budgets, addBudget, updateBudget, transactions, formatAmount } = useApp();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [newCategory, setNewCategory] = useState<Category>('food');
  const [newLimit, setNewLimit] = useState('');

  const currentMonth = format(new Date(), 'yyyy-MM');
  
  // Calculate spent for each budget from transactions
  const budgetsWithSpent = useMemo(() => {
    const monthStart = startOfMonth(new Date());
    const monthEnd = endOfMonth(new Date());

    return budgets.filter(b => b.month === currentMonth).map(budget => {
      const spent = transactions
        .filter(t => 
          t.type === 'expense' &&
          t.category === budget.category &&
          isWithinInterval(new Date(t.date), { start: monthStart, end: monthEnd })
        )
        .reduce((sum, t) => sum + t.amount, 0);

      return { ...budget, spent };
    });
  }, [budgets, transactions, currentMonth]);

  // Categories not yet budgeted
  const availableCategories = useMemo(() => {
    const budgetedCategories = budgets
      .filter(b => b.month === currentMonth)
      .map(b => b.category);
    
    const expenseCategories: Category[] = [
      'food', 'transport', 'local_travel', 'utilities', 'entertainment', 
      'shopping', 'health', 'education', 'rent', 'insurance', 'savings',
      'credit_card_emi', 'home_loan_emi', 'personal_loan_emi', 'other'
    ];
    return expenseCategories.filter(c => !budgetedCategories.includes(c));
  }, [budgets, currentMonth]);

  const handleAddBudget = () => {
    if (!newLimit || parseFloat(newLimit) <= 0) {
      toast({
        title: 'Invalid limit',
        description: 'Please enter a valid budget limit.',
        variant: 'destructive',
      });
      return;
    }

    addBudget({
      category: newCategory,
      limit: parseFloat(newLimit),
      spent: 0,
      month: currentMonth,
    });

    toast({
      title: 'Budget created',
      description: `Budget for ${getCategoryLabel(newCategory)} has been set.`,
    });

    setNewLimit('');
    setNewCategory(availableCategories[0] || 'food');
    setShowAddModal(false);
  };

  const handleUpdateBudget = () => {
    if (!editingBudget || !newLimit || parseFloat(newLimit) <= 0) return;

    updateBudget(editingBudget.id, { limit: parseFloat(newLimit) });
    
    toast({
      title: 'Budget updated',
      description: `Budget limit has been updated.`,
    });

    setEditingBudget(null);
    setNewLimit('');
  };

  const getTotalBudget = () => budgetsWithSpent.reduce((sum, b) => sum + b.limit, 0);
  const getTotalSpent = () => budgetsWithSpent.reduce((sum, b) => sum + b.spent, 0);

  return (
    <AppLayout>
      <Seo title="Monthly Budgets — FinTrack" description="Set monthly spending limits per category and track how much of each budget you have used this month." path="/budgets" noindex />
      <div className="px-4 pt-6 pb-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold">Budgets</h1>
            <p className="text-muted-foreground text-sm">{format(new Date(), 'MMMM yyyy')}</p>
          </div>
          {availableCategories.length > 0 && (
            <Button onClick={() => setShowAddModal(true)} size="sm" className="bg-primary hover:bg-primary/90">
              <Plus className="w-4 h-4 mr-2" />
              Add Budget
            </Button>
          )}
        </div>

        {/* Overview Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-5"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <Target className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Budget Progress</p>
              <p className="text-xl font-display font-bold">
                {formatAmount(getTotalSpent())} <span className="text-muted-foreground text-sm font-normal">of {formatAmount(getTotalBudget())}</span>
              </p>
            </div>
          </div>
          
          <Progress 
            value={getTotalBudget() > 0 ? (getTotalSpent() / getTotalBudget()) * 100 : 0} 
            className="h-3"
          />
          
          <p className="text-sm text-muted-foreground mt-2">
            {formatAmount(getTotalBudget() - getTotalSpent())} remaining this month
          </p>
        </motion.div>

        {/* Budget List */}
        <div className="space-y-3">
          {budgetsWithSpent.length > 0 ? (
            budgetsWithSpent.map((budget, index) => {
              const percentage = (budget.spent / budget.limit) * 100;
              const isOverBudget = percentage > 100;
              const isWarning = percentage > 80 && percentage <= 100;

              return (
                <motion.div
                  key={budget.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="glass-card p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <CategoryIcon category={budget.category} showBackground size="lg" />
                      <div>
                        <p className="font-medium">{getCategoryLabel(budget.category)}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatAmount(budget.spent)} of {formatAmount(budget.limit)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isOverBudget && (
                        <AlertCircle className="w-5 h-5 text-expense" />
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit budget for ${budget.category}`}
                        onClick={() => {
                          setEditingBudget(budget);
                          setNewLimit(budget.limit.toString());
                        }}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <Progress
                    value={Math.min(percentage, 100)}
                    className={cn(
                      'h-2',
                      isOverBudget && '[&>div]:bg-expense',
                      isWarning && '[&>div]:bg-warning'
                    )}
                  />

                  <div className="flex justify-between mt-2 text-sm">
                    <span className={cn(
                      isOverBudget ? 'text-expense' : isWarning ? 'text-warning' : 'text-muted-foreground'
                    )}>
                      {percentage.toFixed(0)}% used
                    </span>
                    <span className="text-muted-foreground">
                      {formatAmount(Math.max(0, budget.limit - budget.spent))} left
                    </span>
                  </div>
                </motion.div>
              );
            })
          ) : (
            <div className="glass-card p-8 text-center">
              <Target className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No budgets set</p>
              <p className="text-sm text-muted-foreground mb-4">Create budgets to track your spending</p>
              <Button onClick={() => setShowAddModal(true)} className="bg-primary hover:bg-primary/90">
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Budget
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Add Budget Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="bg-card border-white/10">
          <DialogHeader>
            <DialogTitle className="font-display">Add Budget</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={newCategory} onValueChange={(v) => setNewCategory(v as Category)}>
                <SelectTrigger className="bg-white/5 border-white/10">
                  <SelectValue>
                    <div className="flex items-center gap-2">
                      <CategoryIcon category={newCategory} size="sm" />
                      <span>{getCategoryLabel(newCategory)}</span>
                    </div>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="bg-card border-white/10">
                  {availableCategories.map((cat) => (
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
              <Label>Monthly Limit</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={newLimit}
                onChange={(e) => setNewLimit(e.target.value)}
                className="bg-white/5 border-white/10"
              />
            </div>

            <Button onClick={handleAddBudget} className="w-full bg-primary hover:bg-primary/90">
              Create Budget
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Budget Modal */}
      <Dialog open={!!editingBudget} onOpenChange={() => setEditingBudget(null)}>
        <DialogContent className="bg-card border-white/10">
          <DialogHeader>
            <DialogTitle className="font-display">Edit Budget</DialogTitle>
          </DialogHeader>

          {editingBudget && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <CategoryIcon category={editingBudget.category} showBackground size="lg" />
                <span className="font-medium">{getCategoryLabel(editingBudget.category)}</span>
              </div>

              <div className="space-y-2">
                <Label>Monthly Limit</Label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={newLimit}
                  onChange={(e) => setNewLimit(e.target.value)}
                  className="bg-white/5 border-white/10"
                />
              </div>

              <Button onClick={handleUpdateBudget} className="w-full bg-primary hover:bg-primary/90">
                Update Budget
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
