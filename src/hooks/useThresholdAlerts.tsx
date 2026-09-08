import { useEffect, useRef } from 'react';
import { format, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { addNotificationToHistory } from '@/pages/NotificationHistory';

type AlertKind = 'spending_limit' | 'emergency_fund';

const STORAGE_PREFIX = 'threshold_alert_sent';

function dayKey(kind: AlertKind): string {
  return `${STORAGE_PREFIX}_${kind}_${format(new Date(), 'yyyy-MM-dd')}`;
}

function alreadySentToday(kind: AlertKind): boolean {
  try {
    return localStorage.getItem(dayKey(kind)) === 'true';
  } catch {
    return false;
  }
}

function markSentToday(kind: AlertKind): void {
  try {
    const key = dayKey(kind);
    localStorage.setItem(key, 'true');
    Object.keys(localStorage)
      .filter((k) => k.startsWith(STORAGE_PREFIX) && !k.endsWith(format(new Date(), 'yyyy-MM-dd')))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* storage unavailable — alert simply repeats next load */
  }
}

/**
 * Optional, opt-in alerts:
 *  - monthly spending above a user-set limit
 *  - emergency fund balance below a user-set threshold
 * Both are throttled to once per day per kind.
 */
export function useThresholdAlerts() {
  const { transactions, formatAmount, session, currency } = useApp();
  const checked = useRef(false);

  useEffect(() => {
    if (!session?.user || checked.current) return;
    if (transactions.length === 0) return;
    checked.current = true;

    (async () => {
      const { data: profile } = await supabase
        .from('profiles')
        .select(
          'email_spending_limit_alerts, spending_limit_amount, email_emergency_fund_alerts, emergency_fund_threshold'
        )
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (!profile) return;

      const notify = async (
        kind: AlertKind,
        title: string,
        message: string,
        current: number,
        threshold: number
      ) => {
        if (alreadySentToday(kind)) return;
        markSentToday(kind);
        addNotificationToHistory({ type: 'warning', title, message });
        toast({ title, description: message, variant: 'destructive' });
        try {
          await supabase.functions.invoke('send-threshold-alert', {
            body: { kind, current, threshold, currencySymbol: currency.symbol },
          });
        } catch (err) {
          console.error('Threshold alert email failed', err);
        }
      };

      // Spending over the set monthly limit
      const limit = Number(profile.spending_limit_amount || 0);
      if (profile.email_spending_limit_alerts && limit > 0) {
        const start = startOfMonth(new Date());
        const end = endOfMonth(new Date());
        const spent = transactions
          .filter(
            (t) =>
              t.type === 'expense' &&
              isWithinInterval(new Date(t.date), { start, end })
          )
          .reduce((sum, t) => sum + t.amount, 0);

        if (spent > limit) {
          await notify(
            'spending_limit',
            '🚨 Spending limit crossed',
            `You've spent ${formatAmount(spent)} this month, above your ${formatAmount(limit)} limit.`,
            spent,
            limit
          );
        }
      }

      // Emergency fund below the set threshold
      const floor = Number(profile.emergency_fund_threshold || 0);
      if (profile.email_emergency_fund_alerts && floor > 0) {
        const { data: fundTxns } = await supabase
          .from('emergency_fund_transactions')
          .select('type, amount')
          .eq('user_id', session.user.id);

        const balance = (fundTxns || []).reduce(
          (sum: number, t: any) =>
            sum + (t.type === 'deposit' ? Number(t.amount) : -Number(t.amount)),
          0
        );

        if (balance < floor) {
          await notify(
            'emergency_fund',
            '⚠️ Emergency fund is low',
            `Your emergency fund is at ${formatAmount(balance)}, below your ${formatAmount(floor)} threshold.`,
            balance,
            floor
          );
        }
      }
    })();
  }, [session, transactions, currency, formatAmount]);
}
