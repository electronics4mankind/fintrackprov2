import { useState, useEffect } from 'react';
import { Mail, MailCheck, Loader2, Send } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useApp } from '@/contexts/AppContext';
import { toast } from '@/hooks/use-toast';

export function EmailNotificationSettings() {
  const { user, budgets, transactions, formatAmount, currency } = useApp();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [emailWeeklySummary, setEmailWeeklySummary] = useState(false);
  const [emailBudgetAlerts, setEmailBudgetAlerts] = useState(false);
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
        .select('email_weekly_summary, email_budget_alerts, name, email')
        .eq('user_id', user?.id)
        .single();

      if (error) throw error;

      setEmailWeeklySummary(data?.email_weekly_summary ?? false);
      setEmailBudgetAlerts(data?.email_budget_alerts ?? false);
      setProfileData({ name: data?.name || '', email: data?.email || '' });
    } catch (error) {
      console.error('Error fetching email preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateEmailPreference = async (field: 'email_weekly_summary' | 'email_budget_alerts', value: boolean) => {
    if (!user) return;
    
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ [field]: value })
        .eq('user_id', user.id);

      if (error) throw error;

      if (field === 'email_weekly_summary') {
        setEmailWeeklySummary(value);
      } else {
        setEmailBudgetAlerts(value);
      }

      toast({
        title: value ? 'Email notifications enabled' : 'Email notifications disabled',
        description: value 
          ? `You'll receive ${field === 'email_weekly_summary' ? 'weekly summary' : 'budget alert'} emails.`
          : `${field === 'email_weekly_summary' ? 'Weekly summary' : 'Budget alert'} emails have been turned off.`,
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
      // Calculate monthly stats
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

      {/* Test Button */}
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

      {/* Budget Alerts */}
      <div className="flex items-center justify-between">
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
