import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Building2, ChevronRight, Landmark, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { fetchLinkedMainTransactions, linkedEntriesForAccount } from '@/lib/otherAccountsLink';

interface Row {
  id: string;
  bank_name: string;
  holder_name: string;
  opening_balance: number;
  balance: number;
  running: { label: string; amount: number; balance: number }[];
}

export function OtherAccountsWidget() {
  const { session, formatAmount } = useApp();
  const navigate = useNavigate();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Row | null>(null);
  const [balanceInput, setBalanceInput] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!session?.user) return;
    setLoading(true);
    const [{ data: accs }, { data: txns }, mainTxns] = await Promise.all([
      supabase
        .from('other_accounts')
        .select('id, bank_name, holder_name, opening_balance')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('other_account_transactions')
        .select('account_id, type, amount, note, date')
        .eq('user_id', session.user.id),
      fetchLinkedMainTransactions(session.user.id),
    ]);

    const list: Row[] = (accs || []).map((a: any) => {
      const opening = Number(a.opening_balance || 0);
      const entries = [
        ...(txns || [])
          .filter((t: any) => t.account_id === a.id)
          .map((t: any) => ({
            type: t.type === 'debit' ? 'debit' : 'credit',
            amount: Number(t.amount),
            note: t.note as string | null,
            date: t.date as string,
          })),
        ...linkedEntriesForAccount(mainTxns, a.bank_name).map((e) => ({
          type: e.type,
          amount: e.amount,
          note: e.note,
          date: e.date,
        })),
      ].sort((x, y) => new Date(x.date).getTime() - new Date(y.date).getTime());

      let running = opening;
      const withRunning = entries.map((e) => {
        running += e.type === 'credit' ? e.amount : -e.amount;
        return {
          label: e.note || (e.type === 'credit' ? 'Credit' : 'Debit'),
          amount: e.type === 'credit' ? e.amount : -e.amount,
          balance: running,
        };
      });

      return {
        id: a.id,
        bank_name: a.bank_name,
        holder_name: a.holder_name,
        opening_balance: opening,
        balance: running,
        running: withRunning.slice(-3).reverse(),
      };
    });

    setRows(list);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const openEdit = (row: Row) => {
    setEditing(row);
    setBalanceInput(String(row.opening_balance || ''));
  };

  const saveBalance = async () => {
    if (!editing) return;
    setSaving(true);
    const { error } = await supabase
      .from('other_accounts')
      .update({ opening_balance: Number(balanceInput || 0) })
      .eq('id', editing.id);
    setSaving(false);
    if (error) {
      toast({ title: 'Could not update balance', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Balance updated', description: `${editing.bank_name} saved.` });
    setEditing(null);
    load();
  };

  if (loading || rows.length === 0) return null;

  const total = rows.reduce((sum, r) => sum + r.balance, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-4"
      data-testid="dashboard-other-accounts"
    >
      <div className="flex items-center justify-between mb-3 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Landmark className="w-4 h-4 text-primary shrink-0" />
          <h2 className="font-display font-semibold text-base truncate">Other Accounts</h2>
        </div>
        <button
          className="text-xs text-primary flex items-center shrink-0"
          onClick={() => navigate('/other-accounts')}
        >
          Manage <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <p className="text-xs text-muted-foreground mb-3">
        Total across accounts <span className="font-semibold text-foreground">{formatAmount(total)}</span>
      </p>

      <div className="space-y-3">
        {rows.map((row) => (
          <div key={row.id} className="rounded-xl bg-white/5 p-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4 text-primary" />
              </div>
              <button
                className="flex-1 min-w-0 text-left"
                onClick={() => navigate(`/other-accounts/${row.id}`)}
              >
                <p className="font-medium truncate">{row.bank_name}</p>
                <p className="text-xs text-muted-foreground truncate">{row.holder_name}</p>
              </button>
              <div className="text-right shrink-0">
                <p className="font-display font-bold text-sm">{formatAmount(row.balance)}</p>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  aria-label={`Edit ${row.bank_name} balance`}
                  onClick={() => openEdit(row)}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            {row.running.length > 0 && (
              <div className="mt-2 space-y-1 border-t border-white/5 pt-2">
                {row.running.map((entry, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-muted-foreground truncate">{entry.label}</span>
                    <span className="flex items-center gap-2 shrink-0">
                      <span className={entry.amount >= 0 ? 'text-income' : 'text-expense'}>
                        {entry.amount >= 0 ? '+' : '-'}{formatAmount(Math.abs(entry.amount))}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {formatAmount(entry.balance)}
                      </span>
                    </span>
                  </div>
                ))}
                <p className="text-[10px] text-muted-foreground pt-0.5">Running balance</p>
              </div>
            )}
          </div>
        ))}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="bg-card border-white/10">
          <DialogHeader>
            <DialogTitle>{editing?.bank_name} balance</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Current Balance</Label>
              <Input
                type="number"
                inputMode="decimal"
                value={balanceInput}
                onChange={(e) => setBalanceInput(e.target.value)}
                placeholder="0.00"
              />
              <p className="text-xs text-muted-foreground">
                Credits and debits recorded on the account are applied on top of this figure.
              </p>
            </div>
            <Button className="w-full" onClick={saveBalance} disabled={saving}>
              {saving ? 'Saving…' : 'Save Balance'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
