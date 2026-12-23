import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Globe, User, Shield, LogOut, ChevronRight, Check, Moon, Sun, Monitor, Download, Smartphone, Trash2, AlertTriangle, Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { AppLayout } from '@/components/layout/AppLayout';
import { Seo } from '@/components/Seo';
import { useApp } from '@/contexts/AppContext';
import { useTheme } from '@/contexts/ThemeContext';
import { CURRENCIES, Currency } from '@/types';
import { toast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { goBackToDashboard } from '@/lib/navigation';
import { NotificationSettings } from '@/components/settings/NotificationSettings';
import { EmailNotificationSettings } from '@/components/settings/EmailNotificationSettings';
import { SecurityOverview } from '@/components/settings/SecurityOverview';
import { DataExport } from '@/components/settings/DataExport';
import { SessionManagement } from '@/components/settings/SessionManagement';
import { RunlightToggle } from '@/components/settings/RunlightToggle';
import { ReducedMotionToggle } from '@/components/settings/ReducedMotionToggle';
import { DebugToggles } from '@/components/settings/DebugToggles';

export default function Settings() {
  const { user, session, currency, setCurrency, logout, refreshTransactions } = useApp();
  const { themeMode, setThemeMode } = useTheme();
  const navigate = useNavigate();
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showMasterDeleteModal, setShowMasterDeleteModal] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleMasterDelete = async () => {
    if (!session?.user || confirmText.trim().toUpperCase() !== 'DELETE') return;
    setIsDeletingAll(true);
    const userId = session.user.id;
    try {
      await Promise.all([
        supabase.from('transactions').delete().eq('user_id', userId),
        supabase.from('budgets').delete().eq('user_id', userId),
        supabase.from('savings_goals').delete().eq('user_id', userId),
        supabase.from('spending_goals').delete().eq('user_id', userId),
        supabase.from('upcoming_payments').delete().eq('user_id', userId),
        supabase.from('emergency_fund_transactions').delete().eq('user_id', userId),
      ]);
      try { localStorage.removeItem(`emergency_fund_target_${userId}`); } catch {}
      await refreshTransactions();
      toast({
        title: 'All data deleted',
        description: 'Your financial data has been permanently erased.',
      });
      setShowMasterDeleteModal(false);
      setConfirmText('');
    } catch (e) {
      toast({
        title: 'Delete failed',
        description: 'Could not delete all data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsDeletingAll(false);
    }
  };

  const handleCurrencyChange = (newCurrency: Currency) => {
    setCurrency(newCurrency);
    setShowCurrencyModal(false);
    toast({
      title: 'Currency updated',
      description: `Your currency has been set to ${newCurrency.name} (${newCurrency.symbol})`,
    });
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      toast({ title: 'Logged out', description: 'You have been signed out.' });
      navigate('/auth', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const settingsSections = [
    {
      title: 'Preferences',
      items: [
        {
          icon: Globe,
          label: 'Currency',
          value: `${currency.symbol} ${currency.code}`,
          onClick: () => setShowCurrencyModal(true),
        },
        {
          icon: themeMode === 'dark' ? Moon : themeMode === 'light' ? Sun : Monitor,
          label: 'Theme',
          value: themeMode.charAt(0).toUpperCase() + themeMode.slice(1),
          isTheme: true,
        },
      ],
    },
    {
      title: 'Account',
      items: [
        {
          icon: User,
          label: 'Profile',
          value: user?.email || '',
          onClick: () => navigate('/profile'),
        },
      ],
    },
  ];

  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showDataExportModal, setShowDataExportModal] = useState(false);
  const [showSessionModal, setShowSessionModal] = useState(false);
  return (
    <AppLayout>
      <Seo title="Settings & Preferences — FinTrack" description="Manage your currency, notifications, appearance, security and data export preferences in FinTrack." path="/settings" noindex />
      <div className="px-4 pt-6 pb-4 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => goBackToDashboard(navigate)}
            className="shrink-0"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center">
            <SettingsIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold">Settings</h1>
            <p className="text-muted-foreground text-sm">Manage your preferences</p>
          </div>
        </div>

        {/* User Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 flex items-center gap-4 cursor-pointer hover:bg-muted/50 transition-colors"
          onClick={() => navigate('/profile')}
        >
          <div className="w-14 h-14 rounded-full bg-primary/20 flex items-center justify-center">
            <span className="text-xl font-display font-bold text-primary">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </span>
          </div>
          <div className="flex-1">
            <p className="font-semibold">{user?.name || 'User'}</p>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        </motion.div>

        {/* Settings Sections */}
        {settingsSections.map((section, sectionIndex) => (
          <motion.div
            key={section.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: sectionIndex * 0.1 }}
          >
            <h2 className="text-sm font-medium text-muted-foreground mb-3">{section.title}</h2>
            <div className="glass-card divide-y divide-border">
              {section.items.map((item) => (
                <div
                  key={item.label}
                  className={cn(
                    'flex items-center justify-between p-4 cursor-pointer hover:bg-muted/50'
                  )}
                  onClick={'isTheme' in item && item.isTheme ? () => setShowThemeModal(true) : item.onClick}
                >
                  <div className="flex items-center gap-3">
                    <item.icon className="w-5 h-5 text-muted-foreground" />
                    <span>{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    {item.value && <span className="text-sm">{item.value}</span>}
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        ))}

        {/* Notification Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Push Notifications</h2>
          <div className="glass-card p-4">
            <NotificationSettings />
          </div>
        </motion.div>

        {/* Email Notification Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Email Notifications</h2>
          <div className="glass-card p-4">
            <EmailNotificationSettings />
          </div>
        </motion.div>

        {/* Appearance */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
        >
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Appearance</h2>
          <div className="glass-card p-4 space-y-4">
            <RunlightToggle />
            <div className="border-t border-border pt-4">
              <ReducedMotionToggle />
            </div>
            <div className="border-t border-border pt-4">
              <DebugToggles />
            </div>
          </div>
        </motion.div>

        {/* Security Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Security & Privacy</h2>
          <div className="glass-card divide-y divide-border">
            <div 
              className="p-4 flex items-center justify-between cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => setShowSecurityModal(true)}
            >
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-green-500" />
                <div>
                  <p className="font-medium">Security Overview</p>
                  <p className="text-sm text-muted-foreground">View security features & data privacy</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </div>
            <div 
              className="p-4 flex items-center justify-between cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => setShowSessionModal(true)}
            >
              <div className="flex items-center gap-3">
                <Smartphone className="w-5 h-5 text-blue-500" />
                <div>
                  <p className="font-medium">Session Management</p>
                  <p className="text-sm text-muted-foreground">View & manage active sessions</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </div>
          </div>
        </motion.div>

        {/* Data Export Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Data Management</h2>
          <div 
            className="glass-card p-4 flex items-center justify-between cursor-pointer hover:bg-muted/50 transition-colors"
            onClick={() => setShowDataExportModal(true)}
          >
            <div className="flex items-center gap-3">
              <Download className="w-5 h-5 text-primary" />
              <div>
                <p className="font-medium">Export Data</p>
                <p className="text-sm text-muted-foreground">Download all your financial data</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </div>

          <div
            className="glass-card p-4 mt-3 flex items-center justify-between cursor-pointer hover:bg-expense/10 transition-colors border border-expense/30"
            onClick={() => setShowMasterDeleteModal(true)}
          >
            <div className="flex items-center gap-3">
              <Trash2 className="w-5 h-5 text-expense" />
              <div>
                <p className="font-medium text-expense">Master Delete</p>
                <p className="text-sm text-muted-foreground">Permanently erase all your data</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </div>
        </motion.div>

        {/* Logout */}
        <Button
          variant="outline"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="w-full border-expense/30 text-expense hover:bg-expense/10"
        >
          {isLoggingOut ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <LogOut className="w-4 h-4 mr-2" />}
          Logout
        </Button>

        {/* Version */}
        <p className="text-center text-xs text-muted-foreground">
          FinTrack v1.0.0
        </p>
      </div>

      {/* Theme Modal */}
      <Dialog open={showThemeModal} onOpenChange={setShowThemeModal}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display">Select Theme</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {([
              { mode: 'light' as const, icon: Sun, label: 'Light', desc: 'Always use light theme' },
              { mode: 'dark' as const, icon: Moon, label: 'Dark', desc: 'Always use dark theme' },
              { mode: 'system' as const, icon: Monitor, label: 'System', desc: 'Match your device settings' },
            ]).map((opt) => (
              <button
                key={opt.mode}
                onClick={() => { setThemeMode(opt.mode); setShowThemeModal(false); }}
                className={cn(
                  'w-full flex items-center justify-between p-3 rounded-xl transition-colors',
                  themeMode === opt.mode
                    ? 'bg-primary/20 border border-primary/30'
                    : 'hover:bg-muted'
                )}
              >
                <div className="flex items-center gap-3">
                  <opt.icon className="w-5 h-5 text-muted-foreground" />
                  <div className="text-left">
                    <p className="font-medium">{opt.label}</p>
                    <p className="text-sm text-muted-foreground">{opt.desc}</p>
                  </div>
                </div>
                {themeMode === opt.mode && <Check className="w-5 h-5 text-primary" />}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Currency Modal */}
      <Dialog open={showCurrencyModal} onOpenChange={setShowCurrencyModal}>
        <DialogContent className="bg-card border-border max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">Select Currency</DialogTitle>
          </DialogHeader>

          <div className="space-y-2">
            {CURRENCIES.map((curr) => (
              <button
                key={curr.code}
                onClick={() => handleCurrencyChange(curr)}
                className={cn(
                  'w-full flex items-center justify-between p-3 rounded-xl transition-colors',
                  currency.code === curr.code
                    ? 'bg-primary/20 border border-primary/30'
                    : 'hover:bg-muted'
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl font-semibold w-10">{curr.symbol}</span>
                  <div className="text-left">
                    <p className="font-medium">{curr.code}</p>
                    <p className="text-sm text-muted-foreground">{curr.name}</p>
                  </div>
                </div>
                {currency.code === curr.code && (
                  <Check className="w-5 h-5 text-primary" />
                )}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Security Modal */}
      <Dialog open={showSecurityModal} onOpenChange={setShowSecurityModal}>
        <DialogContent className="bg-card border-border max-h-[85vh] overflow-y-auto max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <Shield className="w-5 h-5 text-green-500" />
              Security & Privacy
            </DialogTitle>
          </DialogHeader>
          <SecurityOverview />
        </DialogContent>
      </Dialog>

      {/* Session Management Modal */}
      <Dialog open={showSessionModal} onOpenChange={setShowSessionModal}>
        <DialogContent className="bg-card border-border max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-blue-500" />
              Session Management
            </DialogTitle>
          </DialogHeader>
          <SessionManagement />
        </DialogContent>
      </Dialog>

      {/* Data Export Modal */}
      <Dialog open={showDataExportModal} onOpenChange={setShowDataExportModal}>
        <DialogContent className="bg-card border-border max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <Download className="w-5 h-5 text-primary" />
              Export Your Data
            </DialogTitle>
          </DialogHeader>
          <DataExport />
        </DialogContent>
      </Dialog>

      {/* Master Delete Modal */}
      <Dialog open={showMasterDeleteModal} onOpenChange={(o) => { if (!isDeletingAll) { setShowMasterDeleteModal(o); if (!o) setConfirmText(''); } }}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2 text-expense">
              <AlertTriangle className="w-5 h-5" />
              Master Delete
            </DialogTitle>
            <DialogDescription>
              This will permanently delete all your transactions, budgets, savings goals, spending goals, upcoming payments, and emergency fund records. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Type <span className="font-semibold text-foreground">DELETE</span> to confirm.
            </p>
            <Input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              disabled={isDeletingAll}
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => { setShowMasterDeleteModal(false); setConfirmText(''); }} disabled={isDeletingAll}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleMasterDelete}
              disabled={confirmText.trim().toUpperCase() !== 'DELETE' || isDeletingAll}
            >
              {isDeletingAll ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Deleting...</> : <><Trash2 className="w-4 h-4 mr-2" />Delete Everything</>}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
    </AppLayout>
  );
}
