import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  Plus,
  ArrowLeft,
  ArrowDownRight,
  ArrowUpRight,
  Trash2,
  TrendingUp,
  AlertTriangle,
  PiggyBank,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Progress } from '@/components/ui/progress';
import { AppLayout } from '@/components/layout/AppLayout';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { goBackToMore } from '@/lib/navigation';
import { format } from 'date-fns';
import { RouteSeo } from '@/components/Seo';

interface EFTxn {
  id: string;
  type: 'deposit' | 'withdraw';
  amount: number;
  note: string | null;
  date: string;
}

const TARGET_KEY_PREFIX = 'emergency_fund_target_';

export default function EmergencyFund() {
  const { session, formatAmount } = useApp();
  const navigate = useNavigate();
  const [txns, setTxns] = useState<EFTxn[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showTargetModal, setShowTargetModal] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [target, setTarget] = useState<number>(0);
  const [targetInput, setTargetInput] = useState('');
  const [form, setForm] = useState<{ type: 'deposit' | 'withdraw'; amount: string; note: string }>({
    type: 'deposit',
    amount: '',
    note: '',
  });

  useEffect(() => {
    if (!session?.user) return;
    const stored = localStorage.getItem(TARGET_KEY_PREFIX + session.user.id);
    setTarget(stored ? Number(stored) : 0);
    load();
  }, [session]);

  const load = async () => {
    if (!session?.user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('emergency_fund_transactions')
      .select('*')
      .eq('user_id', session.user.id)
      .order('date', { ascending: false });
    if (!error && data) {
      setTxns(
        data.map((t: any) => ({
          id: t.id,
          type: t.type,
          amount: Number(t.amount),
          note: t.note,
          date: t.date,
        }))
      );
    }
    setLoading(false);
  };

  const stats = useMemo(() => {
    const deposits = txns.filter(t => t.type === 'deposit').reduce((s, t) => s + t.amount, 0);
    const withdrawals = txns.filter(t => t.type === 'withdraw').reduce((s, t) => s + t.amount, 0);
    const balance = deposits - withdrawals;
    const progress = target > 0 ? Math.min((balance / target) * 100, 100) : 0;
    return { deposits, withdrawals, balance, progress };
  }, [txns, target]);

  const handleSubmit = async () => {
    const amount = parseFloat(form.amount);
    if (!amount || amount <= 0) {
      toast({ title: 'Invalid amount', description: 'Please enter a valid amount.', variant: 'destructive' });
      return;
    }
    if (form.type === 'withdraw' && amount > stats.balance) {
      toast({
        title: 'Insufficient balance',
        description: `Your fund balance is ${formatAmount(stats.balance)}.`,
        variant: 'destructive',
      });
      return;
    }
    if (!session?.user) return;
    const { error } = await supabase.from('emergency_fund_transactions').insert({
      user_id: session.user.id,
      type: form.type,
      amount,
      note: form.note.trim() || null,
    });
    if (error) {
      toast({ title: 'Failed', description: error.message, variant: 'destructive' });
      return;
    }
    toast({
      title: form.type === 'deposit' ? 'Money added' : 'Money withdrawn',
      description: `${formatAmount(amount)} ${form.type === 'deposit' ? 'added to' : 'withdrawn from'} your emergency fund.`,
    });
    setForm({ type: 'deposit', amount: '', note: '' });
    setShowModal(false);
    load();
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const { error } = await supabase.from('emergency_fund_transactions').delete().eq('id', deleteId);
    if (!error) {
      toast({ title: 'Removed', description: 'Entry deleted.' });
      load();
    }
    setDeleteId(null);
  };

  const saveTarget = () => {
    const v = parseFloat(targetInput);
    if (!v || v <= 0) {
      toast({ title: 'Invalid target', variant: 'destructive' });
      return;
    }
    if (!session?.user) return;
    localStorage.setItem(TARGET_KEY_PREFIX + session.user.id, String(v));
    setTarget(v);
    setShowTargetModal(false);
    setTargetInput('');
    toast({ title: 'Target updated', description: `New target: ${formatAmount(v)}` });
  };

  const openModal = (type: 'deposit' | 'withdraw') => {
    setForm({ type, amount: '', note: '' });
    setShowModal(true);
  };

  return (
    <AppLayout>
      <RouteSeo path="/emergency-fund" />
      <div className="px-4 pt-6 pb-24 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" aria-label="Back to More" onClick={() => goBackToMore(navigate)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-display font-bold">Emergency Fund</h1>
            <p className="text-sm text-muted-foreground">Your safety net for unexpected expenses</p>
          </div>
        </div>

        {/* Hero balance card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card gradient-border p-6 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-40 h-40 bg-primary/10 rounded-full blur-3xl" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-1">
              <Shield className="w-4 h-4 text-primary" />
              <p className="text-sm text-muted-foreground">Total Fund Balance</p>
            </div>
            <h2 className="text-4xl font-display font-bold mb-4">{formatAmount(stats.balance)}</h2>

            {target > 0 ? (
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Goal: {formatAmount(target)}</span>
                  <span>{stats.progress.toFixed(1)}%</span>
                </div>
                <Progress value={stats.progress} className="h-2" />
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowTargetModal(true)}
                className="mt-2"
              >
                <TrendingUp className="w-4 h-4 mr-2" /> Set Target
              </Button>
            )}

            {target > 0 && (
              <div className="flex gap-3 mt-2">
                <button
                  onClick={() => { setTargetInput(String(target)); setShowTargetModal(true); }}
                  className="text-xs text-primary hover:underline"
                >
                  Edit target
                </button>
                <button
                  onClick={() => {
                    if (!session?.user) return;
                    localStorage.removeItem(TARGET_KEY_PREFIX + session.user.id);
                    setTarget(0);
                    toast({ title: 'Target removed', description: 'You can set a new target anytime.' });
                  }}
                  className="text-xs text-destructive hover:underline"
                >
                  Delete target
                </button>
              </div>
            )}
          </div>
        </motion.div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 gap-4">
          <div className="stat-card">
            <div className="flex items-center gap-2 text-muted-foreground">
              <ArrowUpRight className="w-4 h-4 text-income" />
              <span className="text-sm">Deposits</span>
            </div>
            <p className="text-xl font-display font-bold text-income">{formatAmount(stats.deposits)}</p>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-2 text-muted-foreground">
              <ArrowDownRight className="w-4 h-4 text-expense" />
              <span className="text-sm">Withdrawals</span>
            </div>
            <p className="text-xl font-display font-bold text-expense">{formatAmount(stats.withdrawals)}</p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-3">
          <Button onClick={() => openModal('deposit')} className="h-12">
            <Plus className="w-5 h-5 mr-2" /> Add Money
          </Button>
          <Button onClick={() => openModal('withdraw')} variant="outline" className="h-12">
            <ArrowDownRight className="w-5 h-5 mr-2" /> Withdraw
          </Button>
        </div>

        {/* Tip card */}
        {stats.balance > 0 && target > 0 && stats.progress < 100 && (
          <div className="glass-card p-4 flex gap-3 items-start border border-primary/20">
            <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-primary" />
            </div>
            <div className="text-sm">
              <p className="font-medium">Keep going!</p>
              <p className="text-muted-foreground">
                You're {formatAmount(target - stats.balance)} away from your goal.
              </p>
            </div>
          </div>
        )}

        {stats.balance === 0 && (
          <div className="glass-card p-6 text-center">
            <PiggyBank className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <p className="font-medium">Start building your safety net</p>
            <p className="text-sm text-muted-foreground">
              Experts recommend saving 3–6 months of expenses for emergencies.
            </p>
          </div>
        )}

        {/* History */}
        <div>
          <h2 className="font-display font-semibold text-lg mb-3">History</h2>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
            </div>
          ) : txns.length === 0 ? (
            <div className="glass-card p-6 text-center text-sm text-muted-foreground">
              No transactions yet.
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence>
                {txns.map(t => (
                  <motion.div
                    key={t.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="glass-card p-3 flex items-center gap-3"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        t.type === 'deposit' ? 'bg-income/15' : 'bg-expense/15'
                      }`}
                    >
                      {t.type === 'deposit' ? (
                        <ArrowUpRight className="w-5 h-5 text-income" />
                      ) : (
                        <ArrowDownRight className="w-5 h-5 text-expense" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium capitalize">{t.type}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {format(new Date(t.date), 'MMM d, yyyy • h:mm a')}
                      </p>
                      {t.note && (
                        <p className="text-xs text-muted-foreground/80 truncate italic">{t.note}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-semibold ${
                          t.type === 'deposit' ? 'text-income' : 'text-expense'
                        }`}
                      >
                        {t.type === 'deposit' ? '+' : '-'}
                        {formatAmount(t.amount)}
                      </p>
                      <button
                        aria-label="Delete this emergency fund entry"
                        onClick={() => setDeleteId(t.id)}
                        className="text-xs text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* Add/Withdraw Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {form.type === 'deposit' ? 'Add to Emergency Fund' : 'Withdraw from Fund'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={form.type === 'deposit' ? 'default' : 'outline'}
                onClick={() => setForm(f => ({ ...f, type: 'deposit' }))}
              >
                <ArrowUpRight className="w-4 h-4 mr-2" /> Deposit
              </Button>
              <Button
                type="button"
                variant={form.type === 'withdraw' ? 'default' : 'outline'}
                onClick={() => setForm(f => ({ ...f, type: 'withdraw' }))}
              >
                <ArrowDownRight className="w-4 h-4 mr-2" /> Withdraw
              </Button>
            </div>
            <div>
              <Label>Amount</Label>
              <Input
                type="number"
                inputMode="decimal"
                placeholder="0.00"
                value={form.amount}
                onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
              />
            </div>
            <div>
              <Label>Note (optional)</Label>
              <Textarea
                placeholder="e.g. Monthly contribution, medical bill"
                value={form.note}
                onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
                rows={2}
              />
            </div>
            <Button onClick={handleSubmit} className="w-full">
              {form.type === 'deposit' ? 'Add Money' : 'Withdraw'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Target Modal */}
      <Dialog open={showTargetModal} onOpenChange={setShowTargetModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Set Fund Target</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              How much would you like to save in your emergency fund?
            </p>
            <Input
              type="number"
              placeholder="e.g. 50000"
              value={targetInput}
              onChange={e => setTargetInput(e.target.value)}
            />
            <Button onClick={saveTarget} className="w-full">Save Target</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={o => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete entry?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the transaction from your emergency fund history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
