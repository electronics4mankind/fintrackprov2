import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Pencil, Trash2, Save, X, TrendingUp, TrendingDown, Loader2 } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useApp } from '@/contexts/AppContext';
import { setCustomCategories, CustomCategory } from '@/lib/categoryResolver';
import { goBackToMore } from '@/lib/navigation';
import { RouteSeo } from '@/components/Seo';

type Row = CustomCategory & { editing?: boolean; draft?: string };

export default function CategoriesManager() {
  const navigate = useNavigate();
  const { session } = useApp();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [newLabel, setNewLabel] = useState('');
  const [newType, setNewType] = useState<'income' | 'expense'>('expense');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!session?.user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('custom_categories')
      .select('id, type, label, icon')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: true });
    if (!error && data) {
      const list = data.map((r) => ({
        id: r.id,
        type: r.type as 'income' | 'expense',
        label: r.label,
        icon: r.icon,
      }));
      setRows(list);
      setCustomCategories(list);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id]);

  const handleAdd = async () => {
    const label = newLabel.trim();
    if (!label || !session?.user) return;
    setSaving(true);
    const { error } = await supabase.from('custom_categories').insert({
      user_id: session.user.id,
      type: newType,
      label,
    });
    setSaving(false);
    if (error) {
      toast({ title: 'Could not add category', description: error.message, variant: 'destructive' });
      return;
    }
    setNewLabel('');
    toast({ title: 'Category added', description: `${label} saved under ${newType}.` });
    load();
  };

  const startEdit = (id: string) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, editing: true, draft: r.label } : r)));
  const cancelEdit = (id: string) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, editing: false, draft: undefined } : r)));

  const commitEdit = async (row: Row) => {
    const draft = row.draft?.trim();
    if (!draft || draft === row.label) return cancelEdit(row.id);
    const { error } = await supabase
      .from('custom_categories')
      .update({ label: draft })
      .eq('id', row.id);
    if (error) {
      toast({ title: 'Rename failed', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Category renamed' });
    load();
  };

  const handleDelete = async (row: Row) => {
    if (!confirm(`Delete "${row.label}"? Existing transactions will keep their history.`)) return;
    const { error } = await supabase.from('custom_categories').delete().eq('id', row.id);
    if (error) {
      toast({ title: 'Delete failed', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Category deleted' });
    load();
  };

  const income = rows.filter((r) => r.type === 'income');
  const expense = rows.filter((r) => r.type === 'expense');

  const Section = ({ title, icon: Icon, list, tone }: {
    title: string; icon: any; list: Row[]; tone: string;
  }) => (
    <div className="glass-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <Icon className={`w-5 h-5 ${tone}`} />
        <h2 className="font-semibold">{title}</h2>
        <span className="ml-auto text-xs text-muted-foreground">{list.length}</span>
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">
          No custom {title.toLowerCase()} categories yet
        </p>
      ) : (
        <ul className="space-y-2">
          {list.map((r) => (
            <li key={r.id} className="flex items-center gap-2 p-2 rounded-lg bg-white/5">
              {r.editing ? (
                <>
                  <Input
                    value={r.draft ?? ''}
                    onChange={(e) =>
                      setRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, draft: e.target.value } : x)))
                    }
                    className="h-8 bg-white/5 border-white/10"
                    autoFocus
                  />
                  <Button size="icon" variant="ghost" onClick={() => commitEdit(r)} className="h-8 w-8">
                    <Save className="w-4 h-4 text-primary" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => cancelEdit(r.id)} className="h-8 w-8">
                    <X className="w-4 h-4" />
                  </Button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm">{r.label}</span>
                  <Button size="icon" variant="ghost" onClick={() => startEdit(r.id)} className="h-8 w-8">
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => handleDelete(r)} className="h-8 w-8">
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <AppLayout>
      <RouteSeo path="/categories" />
      <div className="px-4 pt-6 pb-4 space-y-5">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => goBackToMore(navigate)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-display font-bold">Categories</h1>
            <p className="text-sm text-muted-foreground">Add & rename your own Income and Expense categories</p>
          </div>
        </div>

        {/* Add new */}
        <div className="glass-card p-4 space-y-3">
          <p className="text-sm font-medium">Add a category</p>
          <div className="flex gap-2 p-1 bg-white/5 rounded-lg">
            <button
              type="button"
              onClick={() => setNewType('income')}
              className={`flex-1 py-2 rounded-md text-sm font-medium flex items-center justify-center gap-2 ${
                newType === 'income' ? 'bg-income text-income-foreground' : 'text-muted-foreground'
              }`}
            >
              <TrendingUp className="w-4 h-4" /> Income
            </button>
            <button
              type="button"
              onClick={() => setNewType('expense')}
              className={`flex-1 py-2 rounded-md text-sm font-medium flex items-center justify-center gap-2 ${
                newType === 'expense' ? 'bg-expense text-expense-foreground' : 'text-muted-foreground'
              }`}
            >
              <TrendingDown className="w-4 h-4" /> Expense
            </button>
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="e.g. Side Hustle, Pet Care"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              className="bg-white/5 border-white/10"
            />
            <Button onClick={handleAdd} disabled={saving || !newLabel.trim()}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <Section title="Income" icon={TrendingUp} list={income} tone="text-income" />
            <Section title="Expense" icon={TrendingDown} list={expense} tone="text-expense" />
          </>
        )}
      </div>
    </AppLayout>
  );
}
