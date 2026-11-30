import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDownRight, ArrowLeft, ArrowUpRight, Landmark, Loader2, Pencil, Plus, Trash2, TrendingUp, Wallet } from 'lucide-react';
import type { Database } from '@/integrations/supabase/types';
import { AppLayout } from '@/components/layout/AppLayout';
import { RouteSeo } from '@/components/Seo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { goBackToMore } from '@/lib/navigation';
import { calculateInvestmentSummary } from '@/lib/investmentPortfolio';

const INVESTMENT_CATEGORIES = [
  'PPF', 'EPF', 'SIP', 'Gold ETF', 'Mutual Fund', 'Stocks', 'NPS',
  'Fixed Deposit', 'Bonds', 'Real Estate', 'Other',
] as const;

type InvestmentCategory = (typeof INVESTMENT_CATEGORIES)[number];
type InvestmentHolding = Database['public']['Tables']['investment_holdings']['Row'];
type HoldingForm = {
  name: string;
  category: InvestmentCategory;
  invested_amount: string;
  current_value: string;
  monthly_contribution: string;
  started_on: string;
  notes: string;
};

const emptyForm = (): HoldingForm => ({
  name: '',
  category: 'PPF',
  invested_amount: '',
  current_value: '',
  monthly_contribution: '0',
  started_on: '',
  notes: '',
});

export default function Investments() {
  const { session, formatAmount } = useApp();
  const navigate = useNavigate();
  const [holdings, setHoldings] = useState<InvestmentHolding[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHolding, setEditingHolding] = useState<InvestmentHolding | null>(null);
  const [filterCategory, setFilterCategory] = useState('all');
  const [form, setForm] = useState<HoldingForm>(emptyForm);

  useEffect(() => {
    if (session?.user) {
      void loadHoldings();
    } else {
      setHoldings([]);
      setIsLoading(false);
    }
  }, [session]);

  const loadHoldings = async () => {
    if (!session?.user) return;
    setIsLoading(true);
    const { data, error } = await supabase
      .from('investment_holdings')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false });

    if (error) {
      toast({ title: 'Could not load investments', description: error.message, variant: 'destructive' });
    } else {
      setHoldings(data ?? []);
    }
    setIsLoading(false);
  };

  const summary = useMemo(() => calculateInvestmentSummary(holdings), [holdings]);
  const visibleHoldings = useMemo(
    () => filterCategory === 'all' ? holdings : holdings.filter((holding) => holding.category === filterCategory),
    [filterCategory, holdings],
  );

  const openNewHolding = () => {
    setEditingHolding(null);
    setForm(emptyForm());
    setDialogOpen(true);
  };

  const openEditHolding = (holding: InvestmentHolding) => {
    const category = INVESTMENT_CATEGORIES.find((item) => item === holding.category) ?? 'Other';
    setEditingHolding(holding);
    setForm({
      name: holding.name,
      category,
      invested_amount: String(holding.invested_amount),
      current_value: String(holding.current_value),
      monthly_contribution: String(holding.monthly_contribution),
      started_on: holding.started_on ?? '',
      notes: holding.notes ?? '',
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!session?.user) return;
    if (!form.name.trim()) {
      toast({ title: 'Add an investment name', variant: 'destructive' });
      return;
    }

    const amounts = [form.invested_amount, form.current_value, form.monthly_contribution];
    if (amounts.some((value) => value.trim() === '' || !Number.isFinite(Number(value)) || Number(value) < 0)) {
      toast({ title: 'Check the amounts', description: 'Enter valid amounts of zero or more.', variant: 'destructive' });
      return;
    }

    const holdingData = {
      name: form.name.trim(),
      category: form.category,
      invested_amount: Number(form.invested_amount),
      current_value: Number(form.current_value),
      monthly_contribution: Number(form.monthly_contribution),
      started_on: form.started_on || null,
      notes: form.notes.trim() || null,
    };

    setIsSaving(true);
    const result = editingHolding
      ? await supabase.from('investment_holdings').update(holdingData).eq('id', editingHolding.id).eq('user_id', session.user.id)
      : await supabase.from('investment_holdings').insert({ ...holdingData, user_id: session.user.id });

    if (result.error) {
      toast({ title: 'Could not save investment', description: result.error.message, variant: 'destructive' });
    } else {
      toast({ title: editingHolding ? 'Investment updated' : 'Investment added' });
      setDialogOpen(false);
      await loadHoldings();
    }
    setIsSaving(false);
  };

  const handleDelete = async (holding: InvestmentHolding) => {
    if (!session?.user) return;
    const { error } = await supabase
      .from('investment_holdings')
      .delete()
      .eq('id', holding.id)
      .eq('user_id', session.user.id);

    if (error) {
      toast({ title: 'Could not remove investment', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Investment removed' });
      await loadHoldings();
    }
  };

  const gainLabel = `${summary.gainLoss >= 0 ? '+' : '−'}${formatAmount(Math.abs(summary.gainLoss))}`;
  const gainClass = summary.gainLoss >= 0 ? 'text-primary' : 'text-destructive';

  return (
    <AppLayout>
      <RouteSeo path="/investments" />
      <div className="mx-auto max-w-7xl space-y-6 px-4 pb-8 pt-6 md:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Back to More Options"
              onClick={() => goBackToMore(navigate)}
            >
              <ArrowLeft className="size-5" />
            </Button>
            <div>
              <p className="text-sm font-medium text-primary">Portfolio</p>
              <h1 className="font-display text-2xl font-bold">Investments</h1>
              <p className="mt-1 text-sm text-muted-foreground">Track your holdings, value, and regular contributions.</p>
            </div>
          </div>
          <Button onClick={openNewHolding}>
            <Plus className="size-4" />
            Add investment
          </Button>
        </header>

        <section aria-label="Portfolio summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="glass-card rounded-lg p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">Current value</p>
              <Wallet className="size-4 text-primary" aria-hidden="true" />
            </div>
            <p className="mt-3 text-xl font-semibold tabular-nums">{formatAmount(summary.currentValue)}</p>
          </div>
          <div className="glass-card rounded-lg p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">Total invested</p>
              <Landmark className="size-4 text-primary" aria-hidden="true" />
            </div>
            <p className="mt-3 text-xl font-semibold tabular-nums">{formatAmount(summary.investedAmount)}</p>
          </div>
          <div className="glass-card rounded-lg p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">Gain / loss</p>
              {summary.gainLoss >= 0
                ? <ArrowUpRight className="size-4 text-primary" aria-hidden="true" />
                : <ArrowDownRight className="size-4 text-destructive" aria-hidden="true" />}
            </div>
            <p className={`mt-3 text-xl font-semibold tabular-nums ${gainClass}`}>{gainLabel}</p>
            <p className="mt-1 text-xs text-muted-foreground">{summary.gainLossPercent.toFixed(1)}% overall return</p>
          </div>
          <div className="glass-card rounded-lg p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">Monthly contributions</p>
              <TrendingUp className="size-4 text-primary" aria-hidden="true" />
            </div>
            <p className="mt-3 text-xl font-semibold tabular-nums">{formatAmount(summary.monthlyContribution)}</p>
          </div>
        </section>

        <section aria-labelledby="holdings-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="holdings-heading" className="font-display text-xl font-semibold">Your holdings</h2>
              <p className="text-sm text-muted-foreground">PPF, EPF, SIP, Gold ETF, and more.</p>
            </div>
            <div className="w-full sm:w-56">
              <Label htmlFor="investment-filter" className="sr-only">Filter holdings by type</Label>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger id="investment-filter" aria-label="Filter holdings by type">
                  <SelectValue placeholder="All investment types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All investment types</SelectItem>
                  {INVESTMENT_CATEGORIES.map((category) => (
                    <SelectItem value={category} key={category}>{category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {isLoading ? (
            <div className="flex min-h-40 items-center justify-center text-muted-foreground" role="status">
              <Loader2 className="size-5 animate-spin" />
              <span className="ml-2">Loading investments</span>
            </div>
          ) : visibleHoldings.length === 0 ? (
            <div className="glass-card rounded-lg px-5 py-12 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Landmark className="size-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-semibold">
                {holdings.length === 0 ? 'No investments yet' : `No ${filterCategory} holdings`}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {holdings.length === 0 ? 'Add your first holding to see your portfolio here.' : 'Choose another investment type to see your holdings.'}
              </p>
              {holdings.length === 0 && (
                <Button className="mt-5" onClick={openNewHolding}>
                  <Plus className="size-4" /> Add investment
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {visibleHoldings.map((holding) => {
                const invested = Number(holding.invested_amount);
                const current = Number(holding.current_value);
                const gain = current - invested;
                return (
                  <article key={holding.id} className="glass-card rounded-lg p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <Landmark className="size-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="break-words font-semibold">{holding.name}</h3>
                            <Badge variant="secondary">{holding.category}</Badge>
                          </div>
                          {holding.started_on && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              Started {new Date(`${holding.started_on}T00:00:00`).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button variant="ghost" size="icon" className="size-8" aria-label={`Edit ${holding.name}`} onClick={() => openEditHolding(holding)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="size-8 text-destructive hover:text-destructive" aria-label={`Delete ${holding.name}`} onClick={() => void handleDelete(holding)}>
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-5 grid grid-cols-3 gap-3 border-t border-border/60 pt-4">
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Current</p>
                        <p className="mt-1 break-words font-semibold tabular-nums">{formatAmount(current)}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Invested</p>
                        <p className="mt-1 break-words font-medium tabular-nums">{formatAmount(invested)}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Monthly</p>
                        <p className="mt-1 break-words font-medium tabular-nums">{formatAmount(Number(holding.monthly_contribution))}</p>
                      </div>
                    </div>
                    <p className={`mt-3 text-sm font-medium tabular-nums ${gain >= 0 ? 'text-primary' : 'text-destructive'}`}>
                      {gain >= 0 ? 'Gain' : 'Loss'}: {gain >= 0 ? '+' : '−'}{formatAmount(Math.abs(gain))}
                    </p>
                    {holding.notes && <p className="mt-2 break-words text-sm text-muted-foreground">{holding.notes}</p>}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingHolding ? 'Edit investment' : 'Add investment'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="holding-name">Investment name</Label>
              <Input id="holding-name" value={form.name} onChange={(event) => setForm((previous) => ({ ...previous, name: event.target.value }))} placeholder="e.g. Retirement PPF" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="holding-category">Investment type</Label>
              <Select value={form.category} onValueChange={(value) => setForm((previous) => ({ ...previous, category: value as InvestmentCategory }))}>
                <SelectTrigger id="holding-category"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {INVESTMENT_CATEGORIES.map((category) => (
                    <SelectItem value={category} key={category}>{category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="holding-invested">Total invested</Label>
              <Input id="holding-invested" type="number" min="0" step="0.01" value={form.invested_amount} onChange={(event) => setForm((previous) => ({ ...previous, invested_amount: event.target.value }))} placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="holding-current">Current value</Label>
              <Input id="holding-current" type="number" min="0" step="0.01" value={form.current_value} onChange={(event) => setForm((previous) => ({ ...previous, current_value: event.target.value }))} placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="holding-monthly">Monthly contribution</Label>
              <Input id="holding-monthly" type="number" min="0" step="0.01" value={form.monthly_contribution} onChange={(event) => setForm((previous) => ({ ...previous, monthly_contribution: event.target.value }))} placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="holding-started">Start date (optional)</Label>
              <Input id="holding-started" type="date" value={form.started_on} onChange={(event) => setForm((previous) => ({ ...previous, started_on: event.target.value }))} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="holding-notes">Notes (optional)</Label>
              <Input id="holding-notes" value={form.notes} onChange={(event) => setForm((previous) => ({ ...previous, notes: event.target.value }))} placeholder="Provider, account reference, or reminder" />
            </div>
          </div>
          <Button onClick={() => void handleSave()} disabled={isSaving} className="w-full">
            {isSaving ? <Loader2 className="size-4 animate-spin" /> : null}
            {editingHolding ? 'Save changes' : 'Add investment'}
          </Button>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}