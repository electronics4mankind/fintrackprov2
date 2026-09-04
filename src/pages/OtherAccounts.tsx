import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Building2,
  Users,
  User as UserIcon,
  MapPin,
  Trash2,
  Pencil,
  ChevronRight,
  Landmark,
  FileText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { AppLayout } from '@/components/layout/AppLayout';
import { RouteSeo } from '@/components/Seo';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { goBackToMore } from '@/lib/navigation';
import { buildOtherAccountsReportPdf } from '@/lib/otherAccountsPdfExport';
import { fetchLinkedMainTransactions, linkedEntriesForAccount } from '@/lib/otherAccountsLink';

export interface OtherAccount {
  id: string;
  bank_name: string;
  holder_name: string;
  ownership: 'single' | 'joint';
  location: string | null;
  opening_balance: number;
}

interface AccountForm {
  bank_name: string;
  holder_name: string;
  ownership: 'single' | 'joint';
  location: string;
  opening_balance: string;
}

const emptyForm: AccountForm = {
  bank_name: '',
  holder_name: '',
  ownership: 'single',
  location: '',
  opening_balance: '',
};

export default function OtherAccounts() {
  const { session, formatAmount, user, currency } = useApp();
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<OtherAccount[]>([]);
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<AccountForm>(emptyForm);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (session?.user) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const load = async () => {
    if (!session?.user) return;
    setLoading(true);
    const [{ data: accs }, { data: txns }, mainTxns] = await Promise.all([
      supabase
        .from('other_accounts')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('other_account_transactions')
        .select('account_id, type, amount')
        .eq('user_id', session.user.id),
      fetchLinkedMainTransactions(session.user.id),
    ]);

    const list: OtherAccount[] = (accs || []).map((a: any) => ({
      id: a.id,
      bank_name: a.bank_name,
      holder_name: a.holder_name,
      ownership: a.ownership === 'joint' ? 'joint' : 'single',
      location: a.location,
      opening_balance: Number(a.opening_balance || 0),
    }));

    const map: Record<string, number> = {};
    list.forEach((a) => { map[a.id] = a.opening_balance; });
    (txns || []).forEach((t: any) => {
      const delta = t.type === 'credit' ? Number(t.amount) : -Number(t.amount);
      map[t.account_id] = (map[t.account_id] ?? 0) + delta;
    });
    list.forEach((a) => {
      linkedEntriesForAccount(mainTxns, a.bank_name).forEach((e) => {
        map[a.id] = (map[a.id] ?? 0) + (e.type === 'credit' ? e.amount : -e.amount);
      });
    });

    setAccounts(list);
    setBalances(map);
    setLoading(false);
  };

  const totalBalance = useMemo(
    () => accounts.reduce((sum, a) => sum + (balances[a.id] ?? 0), 0),
    [accounts, balances]
  );

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (acc: OtherAccount) => {
    setEditingId(acc.id);
    setForm({
      bank_name: acc.bank_name,
      holder_name: acc.holder_name,
      ownership: acc.ownership,
      location: acc.location || '',
      opening_balance: String(acc.opening_balance || ''),
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!session?.user) return;
    if (!form.bank_name.trim() || !form.holder_name.trim()) {
      toast({
        title: 'Missing details',
        description: 'Bank name and account holder name are required.',
        variant: 'destructive',
      });
      return;
    }

    const payload = {
      user_id: session.user.id,
      bank_name: form.bank_name.trim(),
      holder_name: form.holder_name.trim(),
      ownership: form.ownership,
      location: form.location.trim() || null,
      opening_balance: Number(form.opening_balance || 0),
    };

    const { error } = editingId
      ? await supabase.from('other_accounts').update(payload).eq('id', editingId)
      : await supabase.from('other_accounts').insert(payload);

    if (error) {
      toast({ title: 'Could not save account', description: error.message, variant: 'destructive' });
      return;
    }

    toast({ title: editingId ? 'Account updated' : 'Account added' });
    setShowModal(false);
    setForm(emptyForm);
    setEditingId(null);
    load();
  };

  const handleExportPdf = async () => {
    if (!session?.user) return;
    if (accounts.length === 0) {
      toast({ title: 'Nothing to export', description: 'Add an account first.', variant: 'destructive' });
      return;
    }
    setExporting(true);
    try {
      const [{ data: rows }, mainTxns] = await Promise.all([
        supabase
          .from('other_account_transactions')
          .select('account_id, type, amount, note, date')
          .eq('user_id', session.user.id),
        fetchLinkedMainTransactions(session.user.id),
      ]);

      const items = accounts.map((a) => ({
        bank_name: a.bank_name,
        holder_name: a.holder_name,
        ownership: a.ownership,
        location: a.location,
        opening_balance: a.opening_balance,
        entries: [
          ...(rows || [])
            .filter((t: any) => t.account_id === a.id)
            .map((t: any) => ({
              type: (t.type === 'debit' ? 'debit' : 'credit') as 'credit' | 'debit',
              amount: Number(t.amount),
              note: t.note,
              date: t.date,
            })),
          ...linkedEntriesForAccount(mainTxns, a.bank_name).map((e) => ({
            type: e.type,
            amount: e.amount,
            note: e.note,
            date: e.date,
            linked: true,
          })),
        ],
      }));

      const blob = buildOtherAccountsReportPdf({
        user: { name: user?.name, email: user?.email },
        currency: { code: currency.code, symbol: currency.symbol },
        accounts: items,
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `other_accounts_report_${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast({ title: 'Report downloaded', description: 'All other accounts are included.' });
    } catch (err: any) {
      toast({ title: 'Export failed', description: err?.message || 'Try again.', variant: 'destructive' });
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const { error } = await supabase.from('other_accounts').delete().eq('id', deleteId);
    setDeleteId(null);
    if (error) {
      toast({ title: 'Could not delete', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Account removed' });
    load();
  };

  return (
    <AppLayout>
      <RouteSeo path="/other-accounts" />
      <div className="px-4 pt-6 pb-4 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Back to More options"
            onClick={() => goBackToMore(navigate)}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-xl font-display font-bold">Other Accounts</h1>
            <p className="text-xs text-muted-foreground">
              Kept separate from your dashboard and reports
            </p>
          </div>
        </div>

        {/* Total */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="smoky-glass rainbow-border p-6"
        >
          <div className="relative z-10">
            <p className="text-sm text-muted-foreground mb-1">Total across accounts</p>
            <h2 className="text-3xl font-display font-bold">{formatAmount(totalBalance)}</h2>
            <p className="text-xs text-muted-foreground mt-2">
              {accounts.length} account{accounts.length === 1 ? '' : 's'}
            </p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button onClick={openAdd} className="w-full">
            <Plus className="w-4 h-4 mr-2" /> Add Account
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={handleExportPdf}
            disabled={exporting || accounts.length === 0}
          >
            <FileText className="w-4 h-4 mr-2" />
            {exporting ? 'Preparing…' : 'Export PDF Report'}
          </Button>
        </div>

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        ) : accounts.length === 0 ? (
          <div className="glass-card p-8 text-center">
            <Landmark className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No other accounts yet</p>
            <p className="text-sm text-muted-foreground">
              Add a bank account to track its balance separately
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {accounts.map((acc) => (
              <div key={acc.id} className="glass-card p-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5 text-primary" />
                  </div>
                  <button
                    className="flex-1 min-w-0 text-left"
                    onClick={() => navigate(`/other-accounts/${acc.id}`)}
                  >
                    <p className="font-semibold truncate">{acc.bank_name}</p>
                    <p className="text-sm text-muted-foreground truncate">{acc.holder_name}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        {acc.ownership === 'joint' ? (
                          <Users className="w-3 h-3" />
                        ) : (
                          <UserIcon className="w-3 h-3" />
                        )}
                        {acc.ownership === 'joint' ? 'Joint' : 'Single'}
                      </span>
                      {acc.location && (
                        <span className="flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3" /> {acc.location}
                        </span>
                      )}
                    </div>
                  </button>
                  <div className="text-right shrink-0">
                    <p className="font-display font-bold">{formatAmount(balances[acc.id] ?? 0)}</p>
                    <div className="flex items-center justify-end gap-1 mt-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        aria-label={`Edit ${acc.bank_name}`}
                        onClick={() => openEdit(acc)}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        aria-label={`Delete ${acc.bank_name}`}
                        onClick={() => setDeleteId(acc.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                      <ChevronRight
                        className="w-4 h-4 text-muted-foreground cursor-pointer"
                        onClick={() => navigate(`/other-accounts/${acc.id}`)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="bg-card border-white/10">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Account' : 'Add Account'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Bank Name</Label>
              <Input
                placeholder="e.g. State Bank of India"
                value={form.bank_name}
                onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Account Holder's Name</Label>
              <Input
                placeholder="e.g. Syed Safiur Rahaman"
                value={form.holder_name}
                onChange={(e) => setForm({ ...form, holder_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Joint / Single</Label>
              <Select
                value={form.ownership}
                onValueChange={(v) => setForm({ ...form, ownership: v as 'single' | 'joint' })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-white/10">
                  <SelectItem value="single">Single</SelectItem>
                  <SelectItem value="joint">Joint</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Location</Label>
              <Input
                placeholder="Branch / city"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Current Balance</Label>
              <Input
                type="number"
                inputMode="decimal"
                placeholder="0.00"
                value={form.opening_balance}
                onChange={(e) => setForm({ ...form, opening_balance: e.target.value })}
              />
            </div>
            <Button className="w-full" onClick={handleSave}>
              {editingId ? 'Save Changes' : 'Add Account'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this account?</AlertDialogTitle>
            <AlertDialogDescription>
              The account and all of its credit/debit entries will be removed. This cannot be undone.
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
