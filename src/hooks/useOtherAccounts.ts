import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { fetchLinkedMainTransactions, linkedEntriesForAccount } from '@/lib/otherAccountsLink';

export interface OtherAccountEntry {
  type: 'credit' | 'debit';
  amount: number;
  note: string | null;
  date: string;
  linked: boolean;
}

export interface OtherAccountRow {
  id: string;
  bank_name: string;
  holder_name: string;
  ownership: 'single' | 'joint';
  location: string | null;
  opening_balance: number;
  balance: number;
  entries: OtherAccountEntry[];
}

/**
 * Loads every Other Account for a user together with its manual entries and
 * the linked main-account transfers, then derives each running balance.
 * Used by the Dashboard balance card and the Other Accounts widget so both
 * always show the same figures.
 */
export function useOtherAccounts(userId?: string | null) {
  const [rows, setRows] = useState<OtherAccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    (async () => {
      const [{ data: accs }, { data: txns }, mainTxns] = await Promise.all([
        supabase
          .from('other_accounts')
          .select('id, bank_name, holder_name, ownership, location, opening_balance')
          .eq('user_id', userId)
          .order('created_at', { ascending: true }),
        supabase
          .from('other_account_transactions')
          .select('account_id, type, amount, note, date')
          .eq('user_id', userId),
        fetchLinkedMainTransactions(userId),
      ]);

      const list: OtherAccountRow[] = (accs || []).map((a: any) => {
        const opening = Number(a.opening_balance || 0);
        const entries: OtherAccountEntry[] = [
          ...(txns || [])
            .filter((t: any) => t.account_id === a.id)
            .map((t: any) => ({
              type: (t.type === 'debit' ? 'debit' : 'credit') as 'credit' | 'debit',
              amount: Number(t.amount),
              note: t.note as string | null,
              date: t.date as string,
              linked: false,
            })),
          ...linkedEntriesForAccount(mainTxns, a.bank_name).map((e) => ({
            type: e.type,
            amount: e.amount,
            note: e.note,
            date: e.date,
            linked: true,
          })),
        ].sort((x, y) => new Date(x.date).getTime() - new Date(y.date).getTime());

        const balance = entries.reduce(
          (sum, e) => sum + (e.type === 'credit' ? e.amount : -e.amount),
          opening
        );

        return {
          id: a.id,
          bank_name: a.bank_name,
          holder_name: a.holder_name,
          ownership: a.ownership === 'joint' ? 'joint' : 'single',
          location: a.location ?? null,
          opening_balance: opening,
          balance,
          entries,
        };
      });

      if (active) {
        setRows(list);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const total = rows.reduce((sum, r) => sum + r.balance, 0);
  return { rows, total, loading, reload };
}
