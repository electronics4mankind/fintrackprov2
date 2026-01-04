import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Target, Plus, Edit, Trash2, Calendar, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AppLayout } from '@/components/layout/AppLayout';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';

interface SavingsGoal {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  color: string;
}

export default function SavingsGoals() {
  const { session, formatAmount } = useApp();
  const navigate = useNavigate();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    target_amount: '',
    current_amount: '',
    target_date: '',
  });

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
      setGoals(data.map(g => ({
        id: g.id,
        name: g.name,
        target_amount: Number(g.target_amount),
        current_amount: Number(g.current_amount),
        target_date: g.target_date,
        color: g.color || '#22c55e',
      })));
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
      });
    } else {
      setEditingGoal(null);
      setFormData({ name: '', target_amount: '', current_amount: '0', target_date: '' });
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
    };

    if (editingGoal) {
      const { error } = await supabase
        .from('savings_goals')
        .update(goalData)
        .eq('id', editingGoal.id);

      if (!error) {
        toast({ title: 'Goal updated', description: 'Your savings goal has been updated.' });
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
      toast({ title: 'Goal deleted', description: 'Savings goal has been removed.' });
      loadGoals();
    }
  };

  const handleAddFunds = async (goal: SavingsGoal, amount: number) => {
    const newAmount = goal.current_amount + amount;
    await supabase
      .from('savings_goals')
      .update({ current_amount: newAmount })
      .eq('id', goal.id);
    loadGoals();
  };

  return (
    <AppLayout>
      <div className="px-4 pt-6 pb-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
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
            {goals.map((goal, index) => {
              const progress = (goal.current_amount / goal.target_amount) * 100;
              const remaining = goal.target_amount - goal.current_amount;

              return (
                <motion.div
                  key={goal.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="glass-card p-4"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-10 h-10 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: `${goal.color}20` }}
                      >
                        <Target className="w-5 h-5" style={{ color: goal.color }} />
                      </div>
                      <div>
                        <p className="font-semibold">{goal.name}</p>
                        {goal.target_date && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {format(new Date(goal.target_date), 'MMM d, yyyy')}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleOpenModal(goal)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => handleDelete(goal.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium">{progress.toFixed(0)}%</span>
                    </div>
                    <Progress value={Math.min(progress, 100)} className="h-2" />
                    <div className="flex justify-between text-sm">
                      <span style={{ color: goal.color }}>{formatAmount(goal.current_amount)}</span>
                      <span className="text-muted-foreground">of {formatAmount(goal.target_amount)}</span>
                    </div>
                    {remaining > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {formatAmount(remaining)} remaining
                      </p>
                    )}
                  </div>

                  {/* Quick Add Buttons */}
                  <div className="flex gap-2 mt-3">
                    {[100, 500, 1000].map((amount) => (
                      <Button
                        key={amount}
                        variant="outline"
                        size="sm"
                        className="flex-1 text-xs border-white/10"
                        onClick={() => handleAddFunds(goal, amount)}
                      >
                        +{amount}
                      </Button>
                    ))}
                  </div>
                </motion.div>
              );
            })}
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

            <Button onClick={handleSave} className="w-full">
              {editingGoal ? 'Update Goal' : 'Create Goal'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
