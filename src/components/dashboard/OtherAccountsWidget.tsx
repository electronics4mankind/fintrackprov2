import { useState } from 'react';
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
import { useOtherAccounts, type OtherAccountRow } from '@/hooks/useOtherAccounts';

interface Props {
  rows: OtherAccountRow[];
  loading: boolean;
  reload: () => void;
}

export function OtherAccountsWidget({ rows, loading, reload }: Props) {
  const { formatAmount } = useApp();
  const navigate = useNavigate();
  const [editing, setEditing] = useState<OtherAccountRow | null>(null);
  const [balanceInput, setBalanceInput] = useState('');
  const [saving, setSaving] = useState(false);

  const openEdit = (row: OtherAccountRow) => {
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
    reload();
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
        {rows.map((row) => {
          let running = row.opening_balance;
          const withRunning = row.entries.map((e) => {
            running += e.type === 'credit' ? e.amount : -e.amount;
            return {
              label: e.note || (e.type === 'credit' ? 'Credit' : 'Debit'),
              amount: e.type === 'credit' ? e.amount : -e.amount,
              balance: running,
            };
          });

          return (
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

              {withRunning.length > 0 && (
                <div className="mt-2 space-y-1 border-t border-white/5 pt-2">
                  {withRunning.slice(-3).reverse().map((entry, i) => (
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
          );
        })}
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
