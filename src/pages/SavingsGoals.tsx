import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Target, Plus, Edit, Trash2, Calendar, ArrowLeft, Sparkles, TrendingUp, Coins } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AppLayout } from '@/components/layout/AppLayout';
import { Seo } from '@/components/Seo';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { goBackToMore } from '@/lib/navigation';
import { format, differenceInDays } from 'date-fns';
import { ProgressRing } from '@/components/goals/ProgressRing';
import { MilestoneTracker } from '@/components/goals/MilestoneBadge';
import { useConfetti } from '@/hooks/useConfetti';
import { GoalCategorySelect, getCategoryById, GOAL_CATEGORIES } from '@/components/goals/GoalCategorySelect';
import { QuickAddModal } from '@/components/goals/QuickAddModal';

interface SavingsGoal {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  color: string;
  category: string;
}

export default function SavingsGoals() {
  const { session, formatAmount } = useApp();
  const navigate = useNavigate();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [celebratingGoalId, setCelebratingGoalId] = useState<string | null>(null);
  const [quickAddGoal, setQuickAddGoal] = useState<SavingsGoal | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    target_amount: '',
    current_amount: '',
    target_date: '',
    category: 'general',
    color: '#22c55e',
  });
  
  const previousAmountsRef = useRef<Record<string, number>>({});
  const { checkAndCelebrate } = useConfetti();

  useEffect(() => {
    if (session?.user) {
      loadGoals();
    }
  }, [session]);

  const loadGoals = async () => {
    if (!session?.user) return;
    setIsLoading(true);

    const { data, error } = await supabase
      .from('savings_goals')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false });

    if (data && !error) {
      const mappedGoals = data.map(g => ({
        id: g.id,
        name: g.name,
        target_amount: Number(g.target_amount),
        current_amount: Number(g.current_amount),
        target_date: g.target_date,
        color: g.color || '#22c55e',
        category: g.category || 'general',
      }));
      
      // Store current amounts for milestone detection
      mappedGoals.forEach(goal => {
        if (previousAmountsRef.current[goal.id] === undefined) {
          previousAmountsRef.current[goal.id] = goal.current_amount;
        }
      });
      
      setGoals(mappedGoals);
    }
    setIsLoading(false);
  };

  const handleOpenModal = (goal?: SavingsGoal) => {
    if (goal) {
      setEditingGoal(goal);
      setFormData({
        name: goal.name,
        target_amount: goal.target_amount.toString(),
        current_amount: goal.current_amount.toString(),
        target_date: goal.target_date || '',
        category: goal.category || 'general',
        color: goal.color,
      });
    } else {
      setEditingGoal(null);
      setFormData({ name: '', target_amount: '', current_amount: '0', target_date: '', category: 'general', color: '#22c55e' });
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!session?.user || !formData.name || !formData.target_amount) return;

    const goalData = {
      name: formData.name,
      target_amount: parseFloat(formData.target_amount),
      current_amount: parseFloat(formData.current_amount) || 0,
      target_date: formData.target_date || null,
      category: formData.category,
      color: formData.color,
    };

    if (editingGoal) {
      const oldProgress = (editingGoal.current_amount / editingGoal.target_amount) * 100;
      const newProgress = (goalData.current_amount / goalData.target_amount) * 100;
      
      const { error } = await supabase
        .from('savings_goals')
        .update(goalData)
        .eq('id', editingGoal.id);

      if (!error) {
        // Check for milestone celebration
        const milestone = checkAndCelebrate(editingGoal.id, oldProgress, newProgress);
        if (milestone) {
          setCelebratingGoalId(editingGoal.id);
          toast({ 
            title: `🎉 ${milestone}% Milestone Reached!`, 
            description: getMilestoneMessage(milestone),
          });
          setTimeout(() => setCelebratingGoalId(null), 2000);
        } else {
          toast({ title: 'Goal updated', description: 'Your savings goal has been updated.' });
        }
        previousAmountsRef.current[editingGoal.id] = goalData.current_amount;
      }
    } else {
      const { error } = await supabase
        .from('savings_goals')
        .insert({ ...goalData, user_id: session.user.id });

      if (!error) {
        toast({ title: 'Goal created', description: 'New savings goal has been added.' });
      }
    }

    setShowModal(false);
    loadGoals();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from('savings_goals')
      .delete()
      .eq('id', id);

    if (!error) {
      delete previousAmountsRef.current[id];
      toast({ title: 'Goal deleted', description: 'Savings goal has been removed.' });
      loadGoals();
    }
  };

  const handleAddFunds = async (goal: SavingsGoal, amount: number) => {
    const oldProgress = (goal.current_amount / goal.target_amount) * 100;
    const newAmount = Math.min(goal.current_amount + amount, goal.target_amount * 2); // Cap at 200%
    const newProgress = (newAmount / goal.target_amount) * 100;
    
    await supabase
      .from('savings_goals')
      .update({ current_amount: newAmount })
      .eq('id', goal.id);
    
    // Check for milestone celebration
    const milestone = checkAndCelebrate(goal.id, oldProgress, newProgress);
    if (milestone) {
      setCelebratingGoalId(goal.id);
      toast({ 
        title: `🎉 ${milestone}% Milestone Reached!`, 
        description: getMilestoneMessage(milestone),
      });
      setTimeout(() => setCelebratingGoalId(null), 2000);
    }
    
    previousAmountsRef.current[goal.id] = newAmount;
    loadGoals();
  };

  const handleQuickAdd = async (amount: number, notes: string) => {
    if (!quickAddGoal) return;
    await handleAddFunds(quickAddGoal, amount);
    if (notes) {
      toast({ description: `Note: ${notes}` });
    }
  };

  const getMilestoneMessage = (milestone: number): string => {
    switch (milestone) {
      case 25: return "Great start! You're building momentum 🚀";
      case 50: return "Halfway there! Keep up the amazing work 💪";
      case 75: return "Almost there! The finish line is in sight 🏁";
      case 100: return "Congratulations! You've achieved your goal! 🏆";
      default: return "You're making progress!";
    }
  };

  const getDaysRemaining = (targetDate: string | null): string | null => {
    if (!targetDate) return null;
    const days = differenceInDays(new Date(targetDate), new Date());
    if (days < 0) return 'Overdue';
    if (days === 0) return 'Due today';
    if (days === 1) return '1 day left';
    return `${days} days left`;
  };

  const getTotalProgress = (): { saved: number; target: number; percentage: number } => {
    const saved = goals.reduce((sum, g) => sum + g.current_amount, 0);
    const target = goals.reduce((sum, g) => sum + g.target_amount, 0);
    return { saved, target, percentage: target > 0 ? (saved / target) * 100 : 0 };
  };

  const totalProgress = getTotalProgress();

  return (
    <AppLayout>
      <Seo title="Savings Goals Tracker — FinTrack" description="Create savings goals with targets and dates, log contributions and watch your progress rings fill up." path="/savings-goals" noindex />
      <div className="px-4 pt-6 pb-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Back to More"
              onClick={() => goBackToMore(navigate)}
              className="shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-display font-bold">Savings Goals</h1>
              <p className="text-muted-foreground text-sm">Track your financial targets</p>
            </div>
          </div>
          <Button onClick={() => handleOpenModal()} size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Add Goal
          </Button>
        </div>

        {/* Overall Progress Card */}
        {goals.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-5"
          >
            <div className="flex items-center gap-4">
              <ProgressRing 
                progress={totalProgress.percentage} 
                size={72} 
                strokeWidth={6}
                color="hsl(var(--primary))"
              />
              <div className="flex-1">
                <p className="text-sm text-muted-foreground mb-1">Total Savings Progress</p>
                <p className="text-xl font-bold">{formatAmount(totalProgress.saved)}</p>
                <p className="text-xs text-muted-foreground">
                  of {formatAmount(totalProgress.target)} target
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <div className="flex items-center gap-1 text-primary">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-sm font-medium">{goals.length} goals</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {goals.filter(g => (g.current_amount / g.target_amount) >= 1).length} completed
                </span>
              </div>
            </div>
          </motion.div>
        )}

        {/* Goals List */}
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        ) : goals.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-8 text-center"
          >
            <Target className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <p className="font-semibold mb-1">No savings goals yet</p>
            <p className="text-sm text-muted-foreground mb-4">
              Start tracking your financial targets
            </p>
            <Button onClick={() => handleOpenModal()}>
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Goal
            </Button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence mode="popLayout">
              {goals.map((goal, index) => {
                const progress = (goal.current_amount / goal.target_amount) * 100;
                const remaining = Math.max(goal.target_amount - goal.current_amount, 0);
                const isCompleted = progress >= 100;
                const isCelebrating = celebratingGoalId === goal.id;
                const daysRemaining = getDaysRemaining(goal.target_date);
                const categoryInfo = getCategoryById(goal.category);
                const CategoryIconComp = categoryInfo.icon;

                return (
                  <motion.div
                    key={goal.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      scale: isCelebrating ? [1, 1.02, 1] : 1,
                    }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{
                      delay: index * 0.1,
                      scale: { duration: 0.5, repeat: isCelebrating ? 2 : 0 },
                    }}
                    className={`glass-card p-4 relative overflow-hidden ${
                      isCompleted ? 'ring-2 ring-primary/50' : ''
                    }`}
                  >
                    {/* Celebration overlay */}
                    {isCelebrating && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: [0, 0.3, 0] }}
                        transition={{ duration: 1 }}
                        className="absolute inset-0 bg-gradient-to-r from-primary/20 via-primary/40 to-primary/20"
                      />
                    )}

                    {/* Completed badge */}
                    {isCompleted && (
                      <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="absolute top-2 right-2 bg-primary/20 text-primary px-2 py-0.5 rounded-full text-xs font-medium flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" />
                        Completed!
                      </motion.div>
                    )}

                    <div className="flex gap-4">
                      {/* Progress Ring */}
                      <div className="flex-shrink-0">
                        <ProgressRing
                          progress={progress}
                          size={64}
                          strokeWidth={5}
                          color={goal.color}
                        />
                      </div>

                      {/* Goal Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <div
                                className="w-6 h-6 rounded-md flex items-center justify-center"
                                style={{ backgroundColor: `${categoryInfo.color}20` }}
                              >
                                <CategoryIconComp
                                  className="w-3.5 h-3.5"
                                  style={{ color: categoryInfo.color }}
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold truncate">{goal.name}</p>
                                <p className="text-xs text-muted-foreground">{categoryInfo.label}</p>
                              </div>
                            </div>

                            {(goal.target_date || daysRemaining) && (
                              <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                {goal.target_date && (
                                  <span className="inline-flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {format(new Date(goal.target_date), 'MMM d, yyyy')}
                                  </span>
                                )}
                                {daysRemaining && (
                                  <span className={daysRemaining === 'Overdue' ? 'text-destructive' : ''}>
                                    {goal.target_date ? '• ' : ''}
                                    {daysRemaining}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              aria-label="Edit goal"
                              onClick={() => handleOpenModal(goal)}
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive"
                              aria-label="Delete goal"
                              onClick={() => handleDelete(goal.id)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>

                        {/* Amount Progress */}
                        <div className="flex justify-between items-baseline text-sm mb-3">
                          <span className="font-medium" style={{ color: goal.color }}>
                            {formatAmount(goal.current_amount)}
                          </span>
                          <span className="text-muted-foreground text-xs">
                            of {formatAmount(goal.target_amount)}
                          </span>
                        </div>

                        {/* Milestone Tracker */}
                        <MilestoneTracker progress={progress} />

                        {/* Quick Add Buttons */}
                        {!isCompleted && (
                          <div className="flex gap-2 mt-3">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 text-xs h-7"
                              onClick={() => setQuickAddGoal(goal)}
                            >
                              <Coins className="w-3 h-3 mr-1" />
                              Add Funds
                            </Button>
                          </div>
                        )}

                        {remaining > 0 && !isCompleted && (
                          <p className="text-xs text-muted-foreground mt-2">
                            {formatAmount(remaining)} more to reach your goal
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Goal Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="bg-card border-white/10">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editingGoal ? 'Edit Goal' : 'New Savings Goal'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="goalName">Goal Name</Label>
              <Input
                id="goalName"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Emergency Fund, Vacation"
                className="bg-white/5 border-white/10"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="targetAmount">Target Amount</Label>
              <Input
                id="targetAmount"
                type="number"
                value={formData.target_amount}
                onChange={(e) => setFormData({ ...formData, target_amount: e.target.value })}
                placeholder="10000"
                className="bg-white/5 border-white/10"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="currentAmount">Current Amount</Label>
              <Input
                id="currentAmount"
                type="number"
                value={formData.current_amount}
                onChange={(e) => setFormData({ ...formData, current_amount: e.target.value })}
                placeholder="0"
                className="bg-white/5 border-white/10"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="targetDate">Target Date (Optional)</Label>
              <Input
                id="targetDate"
                type="date"
                value={formData.target_date}
                onChange={(e) => setFormData({ ...formData, target_date: e.target.value })}
                className="bg-white/5 border-white/10"
              />
            </div>

            <div className="space-y-2">
              <GoalCategorySelect
                value={formData.category}
                onChange={(category) =>
                  setFormData((prev) => ({
                    ...prev,
                    category: category.id,
                    color: category.color,
                  }))
                }
              />
            </div>

            <Button onClick={handleSave} className="w-full">
              {editingGoal ? 'Update Goal' : 'Create Goal'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Quick Add Modal */}
      <QuickAddModal
        open={!!quickAddGoal}
        onOpenChange={(open) => !open && setQuickAddGoal(null)}
        goalName={quickAddGoal?.name || ''}
        onAdd={handleQuickAdd}
        formatAmount={formatAmount}
      />
    </AppLayout>
  );
}
