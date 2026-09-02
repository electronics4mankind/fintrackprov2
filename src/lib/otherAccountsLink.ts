// Shared helpers for the "Other Accounts" vertical.
//
// Main-section transactions whose "Debit To" / "Credit From" text matches an
// Other Account's bank name are mirrored onto that account as read-only,
// linked entries:
//   main expense with debitTo   = bank  → CREDIT on the other account
//   main income  with creditFrom = bank → DEBIT  on the other account

import { supabase } from '@/integrations/supabase/client';

export interface LinkedEntry {
  id: string;
  type: 'credit' | 'debit';
  amount: number;
  note: string | null;
  date: string;
  linked: true;
}

const norm = (v?: string | null) => (v || '').trim().toLowerCase();

export function mapMainTxnToLinkedEntry(
  t: {
    id: string;
    type: string;
    amount: number | string;
    description?: string | null;
    date: string;
    credit_from?: string | null;
    debit_to?: string | null;
  },
  bankName: string
): LinkedEntry | null {
  const bank = norm(bankName);
  if (!bank) return null;
  const amount = Number(t.amount || 0);

  if (t.type === 'expense' && norm(t.debit_to) === bank) {
    return {
      id: `main:${t.id}`,
      type: 'credit',
      amount,
      note: `${t.description || 'Transfer'} (from main account)`,
      date: t.date,
      linked: true,
    };
  }
  if (t.type === 'income' && norm(t.credit_from) === bank) {
    return {
      id: `main:${t.id}`,
      type: 'debit',
      amount,
      note: `${t.description || 'Transfer'} (to main account)`,
      date: t.date,
      linked: true,
    };
  }
  return null;
}

/** Fetches all main transactions that reference any other account by bank name. */
export async function fetchLinkedMainTransactions(userId: string) {
  const { data } = await supabase
    .from('transactions')
    .select('id, type, amount, description, date, credit_from, debit_to')
    .eq('user_id', userId);
  return data || [];
}

/** Linked entries for a single account. */
export function linkedEntriesForAccount(
  mainTxns: Awaited<ReturnType<typeof fetchLinkedMainTransactions>>,
  bankName: string
): LinkedEntry[] {
  return mainTxns
    .map((t: any) => mapMainTxnToLinkedEntry(t, bankName))
    .filter((e): e is LinkedEntry => !!e);
}
