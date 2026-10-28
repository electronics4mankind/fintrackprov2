import { useState, useEffect } from 'react';
import { Mail, MailCheck, Loader2, Send, Calendar, FileText, TrendingDown, ShieldAlert } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useApp } from '@/contexts/AppContext';
import { toast } from '@/hooks/use-toast';
import { format, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { CATEGORY_INFO } from '@/types';

export function EmailNotificationSettings() {
  const { user, budgets, transactions, formatAmount, currency, insights } = useApp();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [sendingMonthlyReport, setSendingMonthlyReport] = useState(false);
  const [emailWeeklySummary, setEmailWeeklySummary] = useState(false);
  const [emailBudgetAlerts, setEmailBudgetAlerts] = useState(false);
  const [emailMonthlyReport, setEmailMonthlyReport] = useState(false);
  const [emailRecurringReminder, setEmailRecurringReminder] = useState(false);
  const [emailSpendingLimitAlerts, setEmailSpendingLimitAlerts] = useState(false);
  const [spendingLimitAmount, setSpendingLimitAmount] = useState('');
  const [emailEmergencyFundAlerts, setEmailEmergencyFundAlerts] = useState(false);
  const [emergencyFundThreshold, setEmergencyFundThreshold] = useState('');
  const [profileData, setProfileData] = useState<{ name: string; email: string } | null>(null);

  useEffect(() => {
    if (user) {
      fetchEmailPreferences();
    }
  }, [user]);

  const fetchEmailPreferences = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('email_weekly_summary, email_budget_alerts, email_monthly_report, email_recurring_reminder, email_spending_limit_alerts, spending_limit_amount, email_emergency_fund_alerts, emergency_fund_threshold, name, email')
        .eq('user_id', user?.id)
        .single();

      if (error) throw error;

      setEmailWeeklySummary(data?.email_weekly_summary ?? false);
      setEmailBudgetAlerts(data?.email_budget_alerts ?? false);
      setEmailMonthlyReport(data?.email_monthly_report ?? false);
      setEmailRecurringReminder(data?.email_recurring_reminder ?? false);
      setEmailSpendingLimitAlerts(data?.email_spending_limit_alerts ?? false);
      setSpendingLimitAmount(data?.spending_limit_amount != null ? String(data.spending_limit_amount) : '');
      setEmailEmergencyFundAlerts(data?.email_emergency_fund_alerts ?? false);
      setEmergencyFundThreshold(data?.emergency_fund_threshold != null ? String(data.emergency_fund_threshold) : '');
      setProfileData({ name: data?.name || '', email: data?.email || '' });
    } catch (error) {
      console.error('Error fetching email preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateEmailPreference = async (
    field: 'email_weekly_summary' | 'email_budget_alerts' | 'email_monthly_report' | 'email_recurring_reminder', 
    value: boolean
  ) => {
    if (!user) return;
    
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ [field]: value })
        .eq('user_id', user.id);

      if (error) throw error;

      if (field === 'email_weekly_summary') setEmailWeeklySummary(value);
      else if (field === 'email_budget_alerts') setEmailBudgetAlerts(value);
      else if (field === 'email_monthly_report') setEmailMonthlyReport(value);
      else if (field === 'email_recurring_reminder') setEmailRecurringReminder(value);

      const labelMap = {
        'email_weekly_summary': 'weekly summary',
        'email_budget_alerts': 'budget alert',
        'email_monthly_report': 'monthly report',
        'email_recurring_reminder': 'payment reminder',
      };

      toast({
        title: value ? 'Email notifications enabled' : 'Email notifications disabled',
        description: value 
          ? `You'll receive ${labelMap[field]} emails.`
          : `${labelMap[field].charAt(0).toUpperCase() + labelMap[field].slice(1)} emails have been turned off.`,
      });
    } catch (error) {
      console.error('Error updating email preference:', error);
      toast({
        title: 'Error',
        description: 'Failed to update email preferences. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const sendTestWeeklySummary = async () => {
    if (!profileData?.email) {
      toast({
        title: 'Email required',
        description: 'Please add an email address to your profile first.',
        variant: 'destructive',
      });
      return;
    }

    setSendingTest(true);
    try {
      const currentMonth = new Date().toISOString().slice(0, 7);
      const monthlyBudgets = budgets.filter(b => b.month === currentMonth);
      const totalBudget = monthlyBudgets.reduce((sum, b) => sum + b.limit, 0);
      
      const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const monthEnd = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);
      
      let totalSpent = 0;
      let totalIncome = 0;
      
      transactions.forEach(t => {
        const txDate = new Date(t.date);
        if (txDate >= monthStart && txDate <= monthEnd) {
          if (t.type === 'expense') totalSpent += t.amount;
          else if (t.type === 'income') totalIncome += t.amount;
        }
      });

      const percentUsed = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
      const savingsRate = totalIncome > 0 ? ((totalIncome - totalSpent) / totalIncome) * 100 : 0;

      const response = await supabase.functions.invoke('send-weekly-summary', {
        body: {
          userId: user?.id,
          email: profileData.email,
          name: profileData.name,
          totalSpent,
          totalBudget,
          percentUsed,
          savingsRate,
          currencySymbol: currency.symbol,
        },
      });

      if (response.error) throw response.error;

      toast({
        title: '📧 Test email sent!',
        description: `Weekly summary sent to ${profileData.email}`,
      });
    } catch (error) {
      console.error('Error sending test email:', error);
      toast({
        title: 'Failed to send test email',
        description: 'Please try again later.',
        variant: 'destructive',
      });
    } finally {
      setSendingTest(false);
    }
  };

  const sendTestMonthlyReport = async () => {
    if (!profileData?.email) {
      toast({
        title: 'Email required',
        description: 'Please add an email address to your profile first.',
        variant: 'destructive',
      });
      return;
    }

    setSendingMonthlyReport(true);
    try {
      const now = new Date();
      const monthStart = startOfMonth(now);
      const monthEnd = endOfMonth(now);

      const monthTransactions = transactions.filter(t => 
        isWithinInterval(new Date(t.date), { start: monthStart, end: monthEnd })
      );

      const totalIncome = monthTransactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

      const totalExpenses = monthTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

      const balance = totalIncome - totalExpenses;
      const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

      // Calculate category breakdown
      const categoryTotals: Record<string, number> = {};
      monthTransactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
          const label = CATEGORY_INFO[t.category]?.label || t.category;
          categoryTotals[label] = (categoryTotals[label] || 0) + t.amount;
        });

      const COLORS = [
        '#10B981', '#EF4444', '#3B82F6', '#F59E0B', '#8B5CF6',
        '#EC4899', '#14B8A6', '#F97316', '#22C55E', '#06B6D4',
      ];

      const topCategories = Object.entries(categoryTotals)
        .map(([name, amount], index) => ({
          name,
          amount,
          percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
          color: COLORS[index % COLORS.length],
        }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 5);

      const insightDescriptions = insights.slice(0, 3).map(i => i.description);

      const response = await supabase.functions.invoke('send-monthly-report', {
        body: {
          email: profileData.email,
          name: profileData.name,
          month: format(now, 'MMMM'),
          year: format(now, 'yyyy'),
          currency: currency.code,
          totalIncome,
          totalExpenses,
          balance,
          savingsRate,
          transactionCount: monthTransactions.length,
          topCategories,
          insights: insightDescriptions,
        },
      });

      if (response.error) throw response.error;

      toast({
        title: '📊 Monthly report sent!',
        description: `Report sent to ${profileData.email}`,
      });
    } catch (error) {
      console.error('Error sending monthly report:', error);
      toast({
        title: 'Failed to send monthly report',
        description: 'Please try again later.',
        variant: 'destructive',
      });
    } finally {
      setSendingMonthlyReport(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-4">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Weekly Summary */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${emailWeeklySummary ? 'bg-primary/20' : 'bg-muted'}`}>
            {emailWeeklySummary ? (
              <MailCheck className="w-5 h-5 text-primary" />
            ) : (
              <Mail className="w-5 h-5 text-muted-foreground" />
            )}
          </div>
          <div>
            <p className="font-medium">Weekly Summary Email</p>
            <p className="text-sm text-muted-foreground">
              Receive spending overview every Monday
            </p>
          </div>
        </div>
        <Switch
          checked={emailWeeklySummary}
          onCheckedChange={(value) => updateEmailPreference('email_weekly_summary', value)}
          disabled={saving}
        />
      </div>

      {/* Test Weekly Summary Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={sendTestWeeklySummary}
        disabled={sendingTest || !profileData?.email}
        className="w-full"
      >
        {sendingTest ? (
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        ) : (
          <Send className="w-4 h-4 mr-2" />
        )}
        Send Test Weekly Summary
      </Button>

      {/* Monthly Report */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${emailMonthlyReport ? 'bg-primary/20' : 'bg-muted'}`}>
            {emailMonthlyReport ? (
              <FileText className="w-5 h-5 text-primary" />
            ) : (
              <FileText className="w-5 h-5 text-muted-foreground" />
            )}
          </div>
          <div>
            <p className="font-medium">Monthly Financial Report</p>
            <p className="text-sm text-muted-foreground">
              Detailed report with charts at month end
            </p>
          </div>
        </div>
        <Switch
          checked={emailMonthlyReport}
          onCheckedChange={(value) => updateEmailPreference('email_monthly_report', value)}
          disabled={saving}
        />
      </div>

      {/* Test Monthly Report Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={sendTestMonthlyReport}
        disabled={sendingMonthlyReport || !profileData?.email}
        className="w-full"
      >
        {sendingMonthlyReport ? (
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        ) : (
          <FileText className="w-4 h-4 mr-2" />
        )}
        Send Test Monthly Report
      </Button>

      {/* Recurring Payment Reminders */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${emailRecurringReminder ? 'bg-warning/20' : 'bg-muted'}`}>
            {emailRecurringReminder ? (
              <Calendar className="w-5 h-5 text-warning" />
            ) : (
              <Calendar className="w-5 h-5 text-muted-foreground" />
            )}
          </div>
          <div>
            <p className="font-medium">Payment Reminders</p>
            <p className="text-sm text-muted-foreground">
              Get notified 3 days before bills are due
            </p>
          </div>
        </div>
        <Switch
          checked={emailRecurringReminder}
          onCheckedChange={(value) => updateEmailPreference('email_recurring_reminder', value)}
          disabled={saving}
        />
      </div>

      {/* Budget Alerts */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${emailBudgetAlerts ? 'bg-primary/20' : 'bg-muted'}`}>
            {emailBudgetAlerts ? (
              <MailCheck className="w-5 h-5 text-primary" />
            ) : (
              <Mail className="w-5 h-5 text-muted-foreground" />
            )}
          </div>
          <div>
            <p className="font-medium">Budget Alert Emails</p>
            <p className="text-sm text-muted-foreground">
              Get notified immediately when budget is exceeded
            </p>
          </div>
        </div>
        <Switch
          checked={emailBudgetAlerts}
          onCheckedChange={(value) => updateEmailPreference('email_budget_alerts', value)}
          disabled={saving}
        />
      </div>
    </div>
  );
}
