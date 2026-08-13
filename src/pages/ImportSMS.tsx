import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { goBackToMore } from '@/lib/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, MessageSquare, RefreshCw, Smartphone, AlertCircle, CheckCircle2, TrendingUp, TrendingDown, Calendar, History, PencilLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { format } from 'date-fns';
import { useApp } from '@/contexts/AppContext';
import { Category, CATEGORY_INFO } from '@/types';
import { CategoryIcon } from '@/components/icons/CategoryIcon';
import { parseSMS, isLikelyTransactionSMS, ParsedSMS } from '@/lib/smsParser';
import { toast } from '@/hooks/use-toast';
import { AppLayout } from '@/components/layout/AppLayout';
import { supabase } from '@/integrations/supabase/client';
import { getCategoryLabel, getCategoryInfo } from '@/lib/categoryResolver';
import { RouteSeo } from '@/components/Seo';

const incomeGroups: { label: string; items: Category[] }[] = [
  { label: 'Income', items: ['salary', 'consultancy', 'freelance', 'investment', 'gift', 'borrowed', 'other'] },
];
const expenseGroups: { label: string; items: Category[] }[] = [
  { label: 'Needs', items: ['food', 'groceries', 'rent', 'local_travel', 'transport', 'utilities', 'health', 'health_insurance', 'health_insurance_emi', 'life_insurance', 'insurance', 'education', 'other'] },
  { label: 'Wants', items: ['entertainment', 'shopping', 'clothing', 'outing', 'books', 'gadgets_emi', 'other'] },
  { label: 'Investment', items: ['sip_emi', 'fd', 'fd_emi', 'ppf', 'ppf_emi', 'savings', 'other'] },
  { label: 'Loans / EMI', items: ['credit_card_emi', 'home_loan_emi', 'personal_loan_emi'] },
];

interface SmsRow {
  id: string;
  parsed: ParsedSMS;
  type: 'income' | 'expense';
  amount: number;
  description: string;
  counterparty: string;
  category: Category;
  remarks: string;
  saved?: boolean;
  ignored?: boolean;
}

interface ImportHistoryEntry {
  id: string;
  smsId: string;
  processedAt: string;
  messageDate: string;
  counterparty: string;
  amount: number;
  detectedType: 'income' | 'expense';
  status: 'approved' | 'skipped';
  description: string;
  remarks?: string;
}

const getConsentStorageKey = (userId?: string) => `fintrack_sms_consent_${userId || 'guest'}`;
const getHistoryStorageKey = (userId?: string) => `fintrack_sms_history_${userId || 'guest'}`;

export default function ImportSMS() {
  const navigate = useNavigate();
  const { addTransaction, currency, session } = useApp();
  const [isNative, setIsNative] = useState(false);
  const [permission, setPermission] = useState<'idle' | 'requesting' | 'granted' | 'denied'>('idle');
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<SmsRow[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [hasConsent, setHasConsent] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [history, setHistory] = useState<ImportHistoryEntry[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const userId = session?.user?.id;
    try {
      setHasConsent(localStorage.getItem(getConsentStorageKey(userId)) === 'true');
      const savedHistory = localStorage.getItem(getHistoryStorageKey(userId));
      setHistory(savedHistory ? JSON.parse(savedHistory) : []);
    } catch {
      setHasConsent(false);
      setHistory([]);
    }
  }, [session?.user?.id]);

  useEffect(() => {
    if (!session?.user) return;

    supabase
      .from('sms_import_history')
      .select('*')
      .eq('user_id', session.user.id)
      .order('processed_at', { ascending: false })
      .limit(50)
      .then(({ data }) => {
        if (!data) return;
        const nextHistory: ImportHistoryEntry[] = data.map((item) => ({
          id: item.id,
          smsId: item.sms_id,
          processedAt: item.processed_at,
          messageDate: item.message_date,
          counterparty: item.counterparty || 'Unknown source',
          amount: Number(item.amount),
          detectedType: item.detected_type as 'income' | 'expense',
          status: item.status as 'approved' | 'skipped',
          description: item.description,
          remarks: item.remarks || undefined,
        }));

        persistHistory(nextHistory);
      });
  }, [session?.user]);

  // Detect native (Capacitor) runtime
  useEffect(() => {
    (async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        setIsNative(Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android');
      } catch {
        setIsNative(false);
      }
    })();
  }, []);

  const requestAndLoad = async () => {
    if (!hasConsent) return;
    setPermission('requesting');
    setLoading(true);
    try {
      const mod: any = await import('capacitor-sms-inbox');
      const SMSInboxReader = mod.SMSInboxReader;

      const perm = await SMSInboxReader.checkPermissions();
      if (perm.sms !== 'granted') {
        const req = await SMSInboxReader.requestPermissions();
        if (req.sms !== 'granted') {
          setPermission('denied');
          setLoading(false);
          return;
        }
      }
      setPermission('granted');

      // Pull last 90 days
      const since = Date.now() - 90 * 24 * 60 * 60 * 1000;
      const result = await SMSInboxReader.getSMSList({
        filter: { minDate: since, maxCount: 500 },
      });
      const msgs: any[] = result?.smsList || result?.sms || [];

      const parsed: SmsRow[] = msgs
        .map((m: any, i: number) => {
          const body: string = m.body || m.message || '';
          const address: string = m.address || m.sender || '';
          const date = new Date(m.date || m.timestamp || Date.now());
          const p = parseSMS(address, body, date);
          return {
            id: String(m.id ?? i) + '-' + date.getTime(),
            parsed: p,
            type: (p.direction === 'income' ? 'income' : 'expense') as 'income' | 'expense',
            amount: p.amount || 0,
            description: p.counterparty || p.bank || 'SMS import',
            counterparty: p.counterparty || p.bank || 'Unknown source',
            category: (p.direction === 'income' ? 'salary' : 'food') as Category,
            remarks: '',
          };
        })
        .filter((r) => isLikelyTransactionSMS(r.parsed))
        .sort((a, b) => b.parsed.rawDate.getTime() - a.parsed.rawDate.getTime());

      setRows(parsed);
      toast({ title: 'SMS scanned', description: `${parsed.length} transaction-like messages found.` });
    } catch (e: any) {
      console.error(e);
      toast({
        title: 'Could not read SMS',
        description: e?.message || 'Plugin not available. Build & run the Android app.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const updateRow = (id: string, updates: Partial<SmsRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...updates } : r)));
  };

  const persistHistory = (nextHistory: ImportHistoryEntry[]) => {
    const userId = session?.user?.id;
    setHistory(nextHistory);
    try {
      localStorage.setItem(getHistoryStorageKey(userId), JSON.stringify(nextHistory.slice(0, 100)));
    } catch {
      // Ignore storage failures
    }
  };

  const addHistoryEntry = async (row: SmsRow, status: 'approved' | 'skipped') => {
    const entry: ImportHistoryEntry = {
      id: `${row.id}-${Date.now()}`,
      smsId: row.id,
      processedAt: new Date().toISOString(),
      messageDate: row.parsed.rawDate.toISOString(),
      counterparty: row.counterparty,
      amount: row.amount,
      detectedType: row.type,
      status,
      description: row.description,
      remarks: row.remarks || undefined,
    };

    persistHistory([entry, ...history]);

    if (session?.user) {
      await supabase.from('sms_import_history').insert({
        user_id: session.user.id,
        sms_id: row.id,
        message_date: row.parsed.rawDate.toISOString(),
        processed_at: entry.processedAt,
        counterparty: row.counterparty,
        amount: row.amount,
        detected_type: row.type,
        status,
        description: row.description,
        remarks: row.remarks || null,
      });
    }
  };

  const approveConsent = () => {
    if (!consentChecked) return;
    const userId = session?.user?.id;
    setHasConsent(true);
    try {
      localStorage.setItem(getConsentStorageKey(userId), 'true');
    } catch {
      // Ignore storage failures
    }
  };

  const saveRow = async (row: SmsRow) => {
    if (!row.amount || row.amount <= 0) {
      toast({ title: 'Amount required', description: 'Set a valid amount before submitting.', variant: 'destructive' });
      return;
    }
    if (!row.remarks.trim()) {
      toast({ title: 'Remarks required', description: 'Add a short note (type / purpose) before submitting.', variant: 'destructive' });
      return;
    }
    setSavingId(row.id);
    try {
      await addTransaction({
        type: row.type,
        amount: row.amount,
        category: row.category,
        description: row.description,
        remarks: row.remarks.trim(),
        date: row.parsed.rawDate,
        creditFrom: row.type === 'income' ? row.counterparty || undefined : undefined,
        debitTo: row.type === 'expense' ? row.counterparty || undefined : undefined,
      });
      await addHistoryEntry(row, 'approved');
      setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, saved: true } : r)));
      toast({ title: 'Transaction added', description: `${currency.symbol}${row.amount.toLocaleString()} saved.` });
    } catch (e: any) {
      toast({ title: 'Save failed', description: e?.message || 'Try again.', variant: 'destructive' });
    } finally {
      setSavingId(null);
    }
  };

  const ignoreRow = (id: string) => {
    const row = rows.find((item) => item.id === id);
    if (row) {
      void addHistoryEntry(row, 'skipped');
    }
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ignored: true } : r)));
  };

  const visibleRows = useMemo(() => rows.filter((r) => !r.ignored && !r.saved), [rows]);
  const editingRow = useMemo(() => rows.find((row) => row.id === editingId) || null, [rows, editingId]);
  const visibleHistory = useMemo(() => history.slice(0, 12), [history]);

  return (
    <AppLayout>
      <RouteSeo path="/import-sms" />
      <div className="min-h-screen pb-24">
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-xl border-b border-border px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => goBackToMore(navigate)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="font-display text-lg font-semibold">Import from SMS</h1>
            <p className="text-xs text-muted-foreground">Auto-detect bank & UPI transactions</p>
          </div>
          {isNative && permission === 'granted' && (
            <Button size="sm" variant="outline" onClick={requestAndLoad} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          )}
        </div>

        <div className="p-4 space-y-4">
          {!isNative && (
            <Alert>
              <Smartphone className="h-4 w-4" />
              <AlertTitle>Android app required</AlertTitle>
              <AlertDescription className="text-sm space-y-2">
                <p>SMS reading is only available in the native Android build of this app — browsers cannot access SMS for privacy reasons.</p>
                <p className="text-xs text-muted-foreground">
                  To enable: Export to GitHub → <code>git pull</code> → <code>npm i</code> → <code>npx cap add android</code> → <code>npm run build</code> → <code>npx cap sync</code> → <code>npx cap run android</code>. Then open this screen on your phone and grant SMS permission.
                </p>
              </AlertDescription>
            </Alert>
          )}

          {isNative && !hasConsent && (
            <Card className="p-6 text-center space-y-4 bg-card border-border">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/15 flex items-center justify-center">
                <MessageSquare className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold">Approve SMS access first</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  FinTrack will only scan transaction-related bank, card, and UPI alerts on your device after you approve this step.
                </p>
              </div>
              <label className="flex items-start gap-3 rounded-xl bg-muted/40 p-3 text-left">
                <Checkbox checked={consentChecked} onCheckedChange={(checked) => setConsentChecked(checked === true)} />
                <span className="text-sm text-muted-foreground">
                  I understand SMS access is used only to detect possible income and expense alerts so I can review them before adding anything.
                </span>
              </label>
              <Button onClick={approveConsent} disabled={!consentChecked} className="w-full">
                Continue
              </Button>
            </Card>
          )}

          {isNative && hasConsent && permission !== 'granted' && (
            <Card className="p-6 text-center space-y-4 bg-card border-border">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/15 flex items-center justify-center">
                <MessageSquare className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold">Read your SMS inbox</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  We'll scan the last 90 days for bank, card and UPI transaction alerts. SMS never leaves your device.
                </p>
              </div>
              {permission === 'denied' && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>Permission denied. Enable SMS access for this app from Android Settings.</AlertDescription>
                </Alert>
              )}
              <Button onClick={requestAndLoad} disabled={loading} className="w-full">
                {loading ? 'Scanning…' : 'Grant access & scan SMS'}
              </Button>
            </Card>
          )}

          {isNative && permission === 'granted' && visibleRows.length === 0 && !loading && (
            <Card className="p-8 text-center bg-card border-border">
              <CheckCircle2 className="w-10 h-10 text-primary mx-auto mb-3" />
              <p className="font-medium">All caught up</p>
              <p className="text-sm text-muted-foreground">No new transaction SMS to import.</p>
            </Card>
          )}

          <div className="space-y-3">
            {visibleRows.map((row, idx) => {
              const isIncome = row.type === 'income';
              return (
                <motion.div
                  key={row.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="mb-3"
                >
                  <Card className="p-4 bg-card border-border space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isIncome ? 'bg-income/15' : 'bg-expense/15'}`}>
                          {isIncome ? <TrendingUp className="w-4 h-4 text-income" /> : <TrendingDown className="w-4 h-4 text-expense" />}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold truncate">
                            {row.counterparty}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {format(row.parsed.rawDate, 'dd MMM yyyy, p')}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`font-display text-lg font-bold ${isIncome ? 'text-income' : 'text-expense'}`}>
                          {isIncome ? '+' : '-'}{currency.symbol}{row.amount.toLocaleString()}
                        </p>
                        {row.parsed.bank && <Badge variant="outline" className="text-[10px] mt-0.5">{row.parsed.bank}</Badge>}
                      </div>
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-2 bg-muted/40 rounded-lg p-2">
                      {row.parsed.body}
                    </p>

                    <div className="flex items-center justify-between rounded-xl bg-muted/35 px-3 py-2">
                      <div className="flex items-center gap-2 text-sm">
                        <CategoryIcon category={row.category} size="sm" />
                        <span>{getCategoryLabel(row.category)}</span>
                      </div>
                      <Badge variant={isIncome ? 'secondary' : 'outline'}>{isIncome ? 'Credit' : 'Debit'}</Badge>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Remarks</p>
                      <p className="text-sm rounded-xl bg-muted/35 px-3 py-2 min-h-[44px]">
                        {row.remarks || 'Add remarks in Edit before submitting'}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <Button variant="outline" className="w-full" onClick={() => setEditingId(row.id)} disabled={savingId === row.id}>
                        <PencilLine className="w-4 h-4 mr-1.5" />
                        Edit
                      </Button>
                      <Button variant="ghost" className="flex-1" onClick={() => ignoreRow(row.id)} disabled={savingId === row.id}>
                        Ignore
                      </Button>
                      <Button
                        className="flex-1"
                        onClick={() => saveRow(row)}
                        disabled={savingId === row.id || !row.remarks.trim()}
                      >
                        {savingId === row.id ? 'Submitting…' : row.remarks.trim() ? 'Submit' : 'Add remarks first'}
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              );
            })}

            {visibleHistory.length > 0 && (
              <section className="space-y-3 pt-2">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-primary" />
                  <h2 className="font-display text-lg font-semibold">Import history</h2>
                </div>

                {visibleHistory.map((entry) => (
                  <Card key={entry.id} className="p-4 bg-card border-border">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{entry.counterparty}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(entry.messageDate), 'dd MMM yyyy, p')} • {entry.description}
                        </p>
                      </div>
                      <Badge variant={entry.status === 'approved' ? 'secondary' : 'outline'}>
                        {entry.status === 'approved' ? 'Approved' : 'Skipped'}
                      </Badge>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Detected: {entry.detectedType === 'income' ? 'Credit' : 'Debit'}</span>
                      <span className={entry.detectedType === 'income' ? 'text-income font-semibold' : 'text-expense font-semibold'}>
                        {entry.detectedType === 'income' ? '+' : '-'}{currency.symbol}{entry.amount.toLocaleString()}
                      </span>
                    </div>
                    {entry.remarks && <p className="mt-2 text-sm text-muted-foreground">{entry.remarks}</p>}
                  </Card>
                ))}
              </section>
            )}
          </div>
        </div>
      </div>

      <Dialog open={!!editingRow} onOpenChange={(open) => !open && setEditingId(null)}>
        <DialogContent className="max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle>Edit detected SMS</DialogTitle>
          </DialogHeader>

          {editingRow && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/35 p-1">
                <Button
                  type="button"
                  variant={editingRow.type === 'income' ? 'default' : 'ghost'}
                  onClick={() => updateRow(editingRow.id, { type: 'income', category: 'salary' })}
                >
                  Credit
                </Button>
                <Button
                  type="button"
                  variant={editingRow.type === 'expense' ? 'default' : 'ghost'}
                  onClick={() => updateRow(editingRow.id, { type: 'expense', category: 'food' })}
                >
                  Debit
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sms-amount">Amount</Label>
                <Input
                  id="sms-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={editingRow.amount}
                  onChange={(e) => updateRow(editingRow.id, { amount: Number(e.target.value) || 0 })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="sms-description">Description</Label>
                <Input
                  id="sms-description"
                  value={editingRow.description}
                  onChange={(e) => updateRow(editingRow.id, { description: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={editingRow.category}
                  onValueChange={(value) => updateRow(editingRow.id, { category: value as Category })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    {(editingRow.type === 'income' ? incomeGroups : expenseGroups).map((group) => (
                      <SelectGroup key={group.label}>
                        <SelectLabel>{group.label}</SelectLabel>
                        {group.items.map((cat) => (
                          <SelectItem key={`${group.label}-${cat}`} value={cat}>
                            {getCategoryLabel(cat)}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sms-remarks">
                  Remarks <span className="text-expense">*</span>
                </Label>
                <Textarea
                  id="sms-remarks"
                  value={editingRow.remarks}
                  onChange={(e) => updateRow(editingRow.id, { remarks: e.target.value })}
                  placeholder={editingRow.type === 'income' ? 'e.g. Salary from office' : 'e.g. Groceries for home'}
                  className="min-h-[88px]"
                />
              </div>

              <Button className="w-full" onClick={() => setEditingId(null)}>
                Save changes
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
