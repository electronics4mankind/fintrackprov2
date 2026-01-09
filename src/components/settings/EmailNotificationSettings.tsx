import { useState, useEffect } from 'react';
import { Mail, MailCheck, Loader2 } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { useApp } from '@/contexts/AppContext';
import { toast } from '@/hooks/use-toast';

export function EmailNotificationSettings() {
  const { user } = useApp();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [emailWeeklySummary, setEmailWeeklySummary] = useState(false);
  const [emailBudgetAlerts, setEmailBudgetAlerts] = useState(false);

  useEffect(() => {
    if (user) {
      fetchEmailPreferences();
    }
  }, [user]);

  const fetchEmailPreferences = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('email_weekly_summary, email_budget_alerts')
        .eq('user_id', user?.id)
        .single();

      if (error) throw error;

      setEmailWeeklySummary(data?.email_weekly_summary ?? false);
      setEmailBudgetAlerts(data?.email_budget_alerts ?? false);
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
              Get notified when approaching budget limits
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
