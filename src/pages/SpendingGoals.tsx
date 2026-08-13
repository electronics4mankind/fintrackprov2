import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Target, TrendingDown, TrendingUp, CheckCircle2, AlertCircle, Edit2, Trash2, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { goBackToMore } from '@/lib/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { AppLayout } from '@/components/layout/AppLayout';
import { CategoryIcon } from '@/components/icons/CategoryIcon';
import { useApp } from '@/contexts/AppContext';
import { Category, CATEGORY_INFO } from '@/types';
import { format, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getCategoryLabel, getCategoryInfo } from '@/lib/categoryResolver';
import { RouteSeo } from '@/components/Seo';

interface SpendingGoal {
  id: string;
  user_id: string;
  category: string;
  target_amount: number;
  month: string;
  created_at: string;
}

export default function SpendingGoals() {
  const { transactions, formatAmount, user } = useApp();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SpendingGoal | null>(null);
  const [newCategory, setNewCategory] = useState<Category>('food');
  const [newTarget, setNewTarget] = useState('');
  
  const currentMonth = format(new Date(), 'yyyy-MM');

  // Fetch spending goals
  const { data: goals = [], isLoading } = useQuery({
    queryKey: ['spending-goals', currentMonth, user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('spending_goals' as any)
        .select('*')
        .eq('user_id', user.id)
        .eq('month', currentMonth);
      
      if (error) throw error;
      return (data as unknown as SpendingGoal[]) || [];
    },
    enabled: !!user?.id,
  });

  // Add goal mutation
  const addGoalMutation = useMutation({
    mutationFn: async (goalData: { category: string; target_amount: number; month: string }) => {
      const { data, error } = await supabase
        .from('spending_goals' as any)
        .insert({
          user_id: user?.id,
          ...goalData,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spending-goals'] });
      toast({
        title: 'Spending goal created',
        description: `Target for ${getCategoryLabel(newCategory)} has been set.`,
      });
      resetForm();
    },
    onError: (error) => {
      toast({
        title: 'Error creating goal',
        description: 'Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Update goal mutation
  const updateGoalMutation = useMutation({
    mutationFn: async ({ id, target_amount }: { id: string; target_amount: number }) => {
      const { error } = await supabase
        .from('spending_goals' as any)
        .update({ target_amount })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spending-goals'] });
      toast({
        title: 'Goal updated',
        description: 'Your spending target has been updated.',
      });
      setEditingGoal(null);
      setNewTarget('');
    },
  });

  // Delete goal mutation
  const deleteGoalMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('spending_goals' as any)
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spending-goals'] });
      toast({
        title: 'Goal deleted',
        description: 'Spending goal has been removed.',
      });
    },
  });

  const resetForm = () => {
    setShowAddModal(false);
    setNewTarget('');
    setNewCategory(availableCategories[0] || 'food');
  };

  // Calculate spent for each goal from transactions
  const goalsWithProgress = useMemo(() => {
    const monthStart = startOfMonth(new Date());
    const monthEnd = endOfMonth(new Date());

    return goals.map(goal => {
      const spent = transactions
        .filter(t => 
          t.type === 'expense' &&
          t.category === goal.category &&
          isWithinInterval(new Date(t.date), { start: monthStart, end: monthEnd })
        )
        .reduce((sum, t) => sum + t.amount, 0);

      const percentage = goal.target_amount > 0 ? (spent / goal.target_amount) * 100 : 0;
      const remaining = Math.max(0, goal.target_amount - spent);
      const isUnderBudget = spent <= goal.target_amount;

      return { ...goal, spent, percentage, remaining, isUnderBudget };
    });
  }, [goals, transactions]);

  // Categories not yet with goals
  const expenseCategories: Category[] = [
    'food', 'transport', 'local_travel', 'utilities', 'entertainment', 
    'shopping', 'health', 'education', 'rent', 'insurance', 'savings',
    'credit_card_emi', 'home_loan_emi', 'personal_loan_emi', 'other'
  ];

  const availableCategories = useMemo(() => {
    const goalCategories = goals.map(g => g.category);
    return expenseCategories.filter(c => !goalCategories.includes(c));
  }, [goals]);

  const handleAddGoal = () => {
    if (!newTarget || parseFloat(newTarget) <= 0) {
      toast({
        title: 'Invalid target',
        description: 'Please enter a valid spending target.',
        variant: 'destructive',
      });
      return;
    }

    addGoalMutation.mutate({
      category: newCategory,
      target_amount: parseFloat(newTarget),
      month: currentMonth,
    });
  };

  const handleUpdateGoal = () => {
    if (!editingGoal || !newTarget || parseFloat(newTarget) <= 0) return;

    updateGoalMutation.mutate({
      id: editingGoal.id,
      target_amount: parseFloat(newTarget),
    });
  };

  // Summary stats
  const totalTarget = goalsWithProgress.reduce((sum, g) => sum + g.target_amount, 0);
  const totalSpent = goalsWithProgress.reduce((sum, g) => sum + g.spent, 0);
  const onTrackCount = goalsWithProgress.filter(g => g.isUnderBudget).length;

  return (
    <AppLayout>
      <RouteSeo path="/spending-goals" />
      <div className="px-4 pt-6 pb-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => goBackToMore(navigate)} className="shrink-0" aria-label="Back to More">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-display font-bold">Spending Goals</h1>
              <p className="text-muted-foreground text-sm">{format(new Date(), 'MMMM yyyy')}</p>
            </div>
          </div>
          {availableCategories.length > 0 && (
            <Button onClick={() => setShowAddModal(true)} size="sm" className="bg-primary hover:bg-primary/90">
              <Plus className="w-4 h-4 mr-2" />
              Add Goal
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
              <p className="text-sm text-muted-foreground">Total Spending Goals</p>
              <p className="text-xl font-display font-bold">
                {formatAmount(totalSpent)} <span className="text-muted-foreground text-sm font-normal">of {formatAmount(totalTarget)}</span>
              </p>
            </div>
          </div>
          
          <Progress 
            value={totalTarget > 0 ? Math.min((totalSpent / totalTarget) * 100, 100) : 0} 
            className={cn(
              'h-3',
              totalSpent > totalTarget && '[&>div]:bg-expense'
            )}
          />
          
          <div className="flex justify-between mt-3">
            <p className="text-sm text-muted-foreground">
              {formatAmount(Math.max(0, totalTarget - totalSpent))} remaining
            </p>
            <p className="text-sm">
              <span className="text-income font-semibold">{onTrackCount}</span>
              <span className="text-muted-foreground"> of {goalsWithProgress.length} on track</span>
            </p>
          </div>
        </motion.div>

        {/* Goals List */}
        <div className="space-y-3">
          {isLoading ? (
            <div className="glass-card p-8 text-center">
              <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
            </div>
          ) : goalsWithProgress.length > 0 ? (
            goalsWithProgress.map((goal, index) => {
              const isOverTarget = goal.percentage > 100;
              const isWarning = goal.percentage > 80 && goal.percentage <= 100;

              return (
                <motion.div
                  key={goal.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="glass-card p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <CategoryIcon category={goal.category as Category} showBackground size="lg" />
                      <div>
                        <p className="font-medium">{CATEGORY_INFO[goal.category as Category]?.label || goal.category}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatAmount(goal.spent)} of {formatAmount(goal.target_amount)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {goal.isUnderBudget ? (
                        <div className="flex items-center gap-1 text-income">
                          <TrendingDown className="w-4 h-4" />
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-expense">
                          <TrendingUp className="w-4 h-4" />
                          <AlertCircle className="w-4 h-4" />
                        </div>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => {
                          setEditingGoal(goal);
                          setNewTarget(goal.target_amount.toString());
                        }}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-expense">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="bg-card border-border">
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Goal</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete this spending goal?
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => deleteGoalMutation.mutate(goal.id)}
                              className="bg-expense hover:bg-expense/90"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>

                  <Progress
                    value={Math.min(goal.percentage, 100)}
                    className={cn(
                      'h-2',
                      isOverTarget && '[&>div]:bg-expense',
                      isWarning && '[&>div]:bg-warning'
                    )}
                  />

                  <div className="flex justify-between mt-2 text-sm">
                    <span className={cn(
                      isOverTarget ? 'text-expense' : isWarning ? 'text-warning' : 'text-income'
                    )}>
                      {goal.percentage.toFixed(0)}% spent
                    </span>
                    <span className="text-muted-foreground">
                      {goal.isUnderBudget 
                        ? `${formatAmount(goal.remaining)} remaining` 
                        : `${formatAmount(goal.spent - goal.target_amount)} over target`
                      }
                    </span>
                  </div>
                </motion.div>
              );
            })
          ) : (
            <div className="glass-card p-8 text-center">
              <Target className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No spending goals set</p>
              <p className="text-sm text-muted-foreground mb-4">Create goals to track category spending limits</p>
              <Button onClick={() => setShowAddModal(true)} className="bg-primary hover:bg-primary/90">
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Goal
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Add Goal Modal */}
      <Dialog open={showAddModal} onOpenChange={(open) => { if (!open) resetForm(); else setShowAddModal(true); }}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display">Add Spending Goal</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={newCategory} onValueChange={(v) => setNewCategory(v as Category)}>
                <SelectTrigger className="bg-muted border-border">
                  <SelectValue>
                    <div className="flex items-center gap-2">
                      <CategoryIcon category={newCategory} size="sm" />
                      <span>{getCategoryLabel(newCategory)}</span>
                    </div>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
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
              <Label>Spending Target (Max)</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={newTarget}
                onChange={(e) => setNewTarget(e.target.value)}
                className="bg-muted border-border"
              />
              <p className="text-xs text-muted-foreground">
                Set a maximum spending limit for this category this month
              </p>
            </div>

            <Button onClick={handleAddGoal} className="w-full bg-primary hover:bg-primary/90" disabled={addGoalMutation.isPending}>
              {addGoalMutation.isPending ? 'Creating...' : 'Create Goal'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Goal Modal */}
      <Dialog open={!!editingGoal} onOpenChange={() => setEditingGoal(null)}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display">Edit Spending Goal</DialogTitle>
          </DialogHeader>

          {editingGoal && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <CategoryIcon category={editingGoal.category as Category} showBackground size="lg" />
                <span className="font-medium">{CATEGORY_INFO[editingGoal.category as Category]?.label}</span>
              </div>

              <div className="space-y-2">
                <Label>Spending Target (Max)</Label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  className="bg-muted border-border"
                />
              </div>

              <Button onClick={handleUpdateGoal} className="w-full bg-primary hover:bg-primary/90" disabled={updateGoalMutation.isPending}>
                {updateGoalMutation.isPending ? 'Updating...' : 'Update Goal'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
