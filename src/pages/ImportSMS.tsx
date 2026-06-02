import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, MessageSquare, RefreshCw, Smartphone, AlertCircle, CheckCircle2, TrendingUp, TrendingDown, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';
import { useApp } from '@/contexts/AppContext';
import { Category, CATEGORY_INFO } from '@/types';
import { CategoryIcon } from '@/components/icons/CategoryIcon';
import { parseSMS, isLikelyTransactionSMS, ParsedSMS } from '@/lib/smsParser';
import { toast } from '@/hooks/use-toast';
import { AppLayout } from '@/components/layout/AppLayout';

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
  category: Category;
  remarks: string;
  saved?: boolean;
  ignored?: boolean;
}

export default function ImportSMS() {
  const navigate = useNavigate();
  const { addTransaction, currency } = useApp();
  const [isNative, setIsNative] = useState(false);
  const [permission, setPermission] = useState<'idle' | 'requesting' | 'granted' | 'denied'>('idle');
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<SmsRow[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);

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

  const updateCategory = (id: string, c: Category) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, category: c } : r)));
  };

  const updateRemarks = (id: string, remarks: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, remarks } : r)));
  };

  const saveRow = async (row: SmsRow) => {
    if (!row.parsed.amount) return;
    if (!row.remarks.trim()) {
      toast({ title: 'Remarks required', description: 'Add a short note (type / purpose) before submitting.', variant: 'destructive' });
      return;
    }
    setSavingId(row.id);
    try {
      await addTransaction({
        type: row.parsed.direction === 'income' ? 'income' : 'expense',
        amount: row.parsed.amount,
        category: row.category,
        description: row.parsed.counterparty || row.parsed.bank || 'SMS import',
        remarks: row.remarks.trim(),
        date: row.parsed.rawDate,
        creditFrom: row.parsed.direction === 'income' ? row.parsed.counterparty || undefined : undefined,
        debitTo: row.parsed.direction === 'expense' ? row.parsed.counterparty || undefined : undefined,
      });
      setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, saved: true } : r)));
      toast({ title: 'Transaction added', description: `${currency.symbol}${row.parsed.amount.toLocaleString()} saved.` });
    } catch (e: any) {
      toast({ title: 'Save failed', description: e?.message || 'Try again.', variant: 'destructive' });
    } finally {
      setSavingId(null);
    }
  };

  const ignoreRow = (id: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ignored: true } : r)));
  };

  const visibleRows = useMemo(() => rows.filter((r) => !r.ignored && !r.saved), [rows]);

  return (
    <AppLayout>
      <div className="min-h-screen pb-24">
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-xl border-b border-border px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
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

          {isNative && permission !== 'granted' && (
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

          <ScrollArea className="space-y-3">
            {visibleRows.map((row, idx) => {
              const groups = row.parsed.direction === 'income' ? incomeGroups : expenseGroups;
              const isIncome = row.parsed.direction === 'income';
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
                            {row.parsed.counterparty || row.parsed.bank || 'Unknown source'}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {format(row.parsed.rawDate, 'dd MMM yyyy, p')}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`font-display text-lg font-bold ${isIncome ? 'text-income' : 'text-expense'}`}>
                          {isIncome ? '+' : '-'}{currency.symbol}{row.parsed.amount?.toLocaleString()}
                        </p>
                        {row.parsed.bank && <Badge variant="outline" className="text-[10px] mt-0.5">{row.parsed.bank}</Badge>}
                      </div>
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-2 bg-muted/40 rounded-lg p-2">
                      {row.parsed.body}
                    </p>

                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1.5">Choose category</p>
                      <Select value={row.category} onValueChange={(v) => updateCategory(row.id, v as Category)}>
                        <SelectTrigger className="bg-white/5 border-white/10">
                          <SelectValue>
                            <div className="flex items-center gap-2">
                              <CategoryIcon category={row.category} size="sm" />
                              <span>{CATEGORY_INFO[row.category].label}</span>
                            </div>
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="bg-card border-white/10">
                          {groups.map((group) => (
                            <SelectGroup key={group.label}>
                              <SelectLabel className="text-xs uppercase tracking-wider text-primary/80">{group.label}</SelectLabel>
                              {group.items.map((cat) => (
                                <SelectItem key={`${group.label}-${cat}`} value={cat}>
                                  <div className="flex items-center gap-2">
                                    <CategoryIcon category={cat} size="sm" />
                                    <span>{CATEGORY_INFO[cat].label}</span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1.5">
                        Remarks <span className="text-expense">*</span>
                        <span className="text-muted-foreground/70 font-normal ml-1">
                          ({isIncome ? 'source / from whom' : 'type of expense / for what'})
                        </span>
                      </p>
                      <Textarea
                        placeholder={isIncome ? 'e.g. October salary from Acme Corp' : 'e.g. Grocery shopping at BigBasket'}
                        value={row.remarks}
                        onChange={(e) => updateRemarks(row.id, e.target.value)}
                        className="min-h-[60px] bg-white/5 border-white/10 text-sm"
                        maxLength={280}
                      />
                    </div>

                    <div className="flex gap-2">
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
          </ScrollArea>
        </div>
      </div>
    </AppLayout>
  );
}
