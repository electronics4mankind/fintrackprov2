import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import {
  ArrowLeft,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  MapPin,
  Plus,
  Trash2,
  Users,
  User as UserIcon,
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
import { AppLayout } from '@/components/layout/AppLayout';
import { RouteSeo } from '@/components/Seo';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { fetchLinkedMainTransactions, linkedEntriesForAccount } from '@/lib/otherAccountsLink';

interface AccountTxn {
  id: string;
  type: 'credit' | 'debit';
  amount: number;
  note: string | null;
  date: string;
  linked?: boolean;
}

interface AccountInfo {
  id: string;
  bank_name: string;
  holder_name: string;
  ownership: 'single' | 'joint';
  location: string | null;
  opening_balance: number;
}

export default function OtherAccountDetail() {
  const { id } = useParams<{ id: string }>();
  const { session, formatAmount } = useApp();
  const navigate = useNavigate();
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [txns, setTxns] = useState<AccountTxn[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<{ type: 'credit' | 'debit'; amount: string; note: string }>({
    type: 'credit',
    amount: '',
    note: '',
  });

  useEffect(() => {
    if (session?.user && id) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, id]);

  const load = async () => {
    if (!session?.user || !id) return;
    setLoading(true);
    const [{ data: acc }, { data: rows }, mainTxns] = await Promise.all([
      supabase.from('other_accounts').select('*').eq('id', id).maybeSingle(),
      supabase
        .from('other_account_transactions')
        .select('*')
        .eq('account_id', id)
        .order('date', { ascending: false }),
      fetchLinkedMainTransactions(session.user.id),
    ]);

    const bankName = acc?.bank_name || '';
    if (acc) {
      setAccount({
        id: acc.id,
        bank_name: acc.bank_name,
        holder_name: acc.holder_name,
        ownership: acc.ownership === 'joint' ? 'joint' : 'single',
        location: acc.location,
        opening_balance: Number(acc.opening_balance || 0),
      });
    }
    const manual: AccountTxn[] = (rows || []).map((t: any) => ({
      id: t.id,
      type: t.type === 'debit' ? 'debit' : 'credit',
      amount: Number(t.amount),
      note: t.note,
      date: t.date,
    }));
    const linked: AccountTxn[] = linkedEntriesForAccount(mainTxns, bankName).map((e) => ({
      id: e.id,
      type: e.type,
      amount: e.amount,
      note: e.note,
      date: e.date,
      linked: true,
    }));
    setTxns(
      [...manual, ...linked].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      )
    );
    setLoading(false);
  };

  const stats = useMemo(() => {
    const credits = txns.filter((t) => t.type === 'credit').reduce((s, t) => s + t.amount, 0);
    const debits = txns.filter((t) => t.type === 'debit').reduce((s, t) => s + t.amount, 0);
    const balance = (account?.opening_balance || 0) + credits - debits;
    return { credits, debits, balance };
  }, [txns, account]);

  const handleSubmit = async () => {
    if (!session?.user || !id) return;
    const amount = parseFloat(form.amount);
    if (!amount || amount <= 0) {
      toast({ title: 'Invalid amount', description: 'Enter an amount greater than zero.', variant: 'destructive' });
      return;
    }
    const { error } = await supabase.from('other_account_transactions').insert({
      user_id: session.user.id,
      account_id: id,
      type: form.type,
      amount,
      note: form.note.trim() || null,
    });
    if (error) {
      toast({ title: 'Could not save entry', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: form.type === 'credit' ? 'Credit added' : 'Debit added' });
    setForm({ type: 'credit', amount: '', note: '' });
    setShowModal(false);
    load();
  };

  const handleDelete = async (txnId: string) => {
    const { error } = await supabase.from('other_account_transactions').delete().eq('id', txnId);
    if (error) {
      toast({ title: 'Could not delete', description: error.message, variant: 'destructive' });
      return;
    }
    load();
  };

  return (
    <AppLayout>
      <RouteSeo path="/other-accounts" />
      <div className="px-4 pt-6 pb-4 space-y-6">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Back to Other Accounts"
            onClick={() => navigate('/other-accounts')}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl font-display font-bold truncate">
              {account?.bank_name || 'Account'}
            </h1>
            <p className="text-xs text-muted-foreground truncate">
              {account?.holder_name}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        ) : !account ? (
          <div className="glass-card p-8 text-center">
            <p className="text-muted-foreground">Account not found</p>
          </div>
        ) : (
          <>
            {/* Mini dashboard */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="smoky-glass rainbow-border p-6"
            >
              <div className="relative z-10">
                <p className="text-sm text-muted-foreground mb-1">Current Balance</p>
                <h2 className="text-3xl font-display font-bold mb-4">
                  {formatAmount(stats.balance)}
                </h2>
                <div className="flex flex-wrap gap-4 text-sm">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Building2 className="w-3.5 h-3.5" /> {account.bank_name}
                  </span>
                  <span className="flex items-center gap-1 text-muted-foreground">
                    {account.ownership === 'joint' ? (
                      <Users className="w-3.5 h-3.5" />
                    ) : (
                      <UserIcon className="w-3.5 h-3.5" />
                    )}
                    {account.ownership === 'joint' ? 'Joint' : 'Single'}
                  </span>
                  {account.location && (
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5" /> {account.location}
                    </span>
                  )}
                </div>
              </div>
            </motion.div>

            <div className="grid grid-cols-2 gap-4">
              <div className="stat-card">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <ArrowUpRight className="w-4 h-4 text-income" />
                  <span className="text-sm">Credits</span>
                </div>
                <p className="text-xl font-display font-bold text-income">
                  {formatAmount(stats.credits)}
                </p>
              </div>
              <div className="stat-card">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <ArrowDownRight className="w-4 h-4 text-expense" />
                  <span className="text-sm">Debits</span>
                </div>
                <p className="text-xl font-display font-bold text-expense">
                  {formatAmount(stats.debits)}
                </p>
              </div>
            </div>

            <Button className="w-full" onClick={() => setShowModal(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add Credit / Debit
            </Button>

            <div>
              <h2 className="font-display font-semibold text-lg mb-3">Entries</h2>
              {txns.length === 0 ? (
                <div className="glass-card p-8 text-center">
                  <p className="text-muted-foreground">No entries yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {txns.map((t) => (
                    <div key={t.id} className="glass-card p-4 flex items-center gap-3">
                      <div
                        className={cn(
                          'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                          t.type === 'credit' ? 'bg-income/15' : 'bg-expense/15'
                        )}
                      >
                        {t.type === 'credit' ? (
                          <ArrowUpRight className="w-5 h-5 text-income" />
                        ) : (
                          <ArrowDownRight className="w-5 h-5 text-expense" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{t.note || (t.type === 'credit' ? 'Credit' : 'Debit')}</p>
                        {t.linked && (
                          <span className="inline-block mt-0.5 text-[10px] px-1.5 py-0.5 rounded bg-primary/15 text-primary">
                            Linked to main account
                          </span>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(t.date), 'dd MMM yyyy, h:mm a')}
                        </p>
                      </div>
                      <p
                        className={cn(
                          'font-semibold',
                          t.type === 'credit' ? 'text-income' : 'text-expense'
                        )}
                      >
                        {t.type === 'credit' ? '+' : '-'}
                        {formatAmount(t.amount)}
                      </p>
                      {!t.linked && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          aria-label="Delete entry"
                          onClick={() => handleDelete(t.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="bg-card border-white/10">
          <DialogHeader>
            <DialogTitle>Add Entry</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant={form.type === 'credit' ? 'default' : 'outline'}
                onClick={() => setForm({ ...form, type: 'credit' })}
              >
                <ArrowUpRight className="w-4 h-4 mr-2" /> Credit
              </Button>
              <Button
                variant={form.type === 'debit' ? 'default' : 'outline'}
                onClick={() => setForm({ ...form, type: 'debit' })}
              >
                <ArrowDownRight className="w-4 h-4 mr-2" /> Debit
              </Button>
            </div>
            <div className="space-y-2">
              <Label>Amount</Label>
              <Input
                type="number"
                inputMode="decimal"
                placeholder="0.00"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Note (Optional)</Label>
              <Textarea
                placeholder="What was this for?"
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </div>
            <Button className="w-full" onClick={handleSubmit}>
              Save Entry
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
