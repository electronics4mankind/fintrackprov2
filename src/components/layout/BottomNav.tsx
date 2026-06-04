import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Search, 
  BarChart3, 
  Home, 
  PieChart, 
  MoreHorizontal, 
  Settings, 
  Sparkles, 
  RefreshCw, 
  LogOut,
  User,
  Share2,
  Info,
  HelpCircle,
  FileText,
  Shield,
  MessageSquare,
  Target,
  CalendarClock,
  Bell,
  TrendingDown,
  ShieldCheck,
  MessageSquareText
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useApp } from '@/contexts/AppContext';
import { toast } from '@/hooks/use-toast';
import { useUnreadNotifications } from '@/hooks/useUnreadNotifications';
import { Badge } from '@/components/ui/badge';
import { consumeMoreFlag } from '@/lib/navigation';

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
}

const navItems: NavItem[] = [
  { icon: Search, label: 'Search', path: '/search' },
  { icon: BarChart3, label: 'Reports', path: '/reports' },
  { icon: Home, label: 'Home', path: '/dashboard' },
  { icon: PieChart, label: 'Budgets', path: '/budgets' },
  { icon: MoreHorizontal, label: 'More', path: '/menu' },
];

const menuSections = [
  {
    title: 'Features',
    items: [
      { icon: Settings, label: 'Settings', path: '/settings', description: 'Currency, preferences' },
      { icon: User, label: 'Profile', path: '/profile', description: 'Your personal info' },
      { icon: Bell, label: 'Notifications', path: '/notifications', description: 'Budget alerts history' },
      { icon: Target, label: 'Savings Goals', path: '/savings-goals', description: 'Track your targets' },
      { icon: TrendingDown, label: 'Spending Goals', path: '/spending-goals', description: 'Set category limits' },
      { icon: CalendarClock, label: 'Upcoming', path: '/upcoming', description: 'Plan payments & income' },
      { icon: Sparkles, label: 'AI Insights', path: '/insights', description: 'Smart analysis' },
      { icon: RefreshCw, label: 'Recurring', path: '/recurring', description: 'Auto transactions' },
    ],
  },
  {
    title: 'Support',
    items: [
      { icon: HelpCircle, label: 'Help', path: '/help', description: 'How to use FinTrack' },
      { icon: MessageSquare, label: 'Contact Us', path: '/contact', description: 'Get in touch' },
      { icon: Info, label: 'FAQ', path: '/faq', description: 'Common questions' },
    ],
  },
  {
    title: 'Legal',
    items: [
      { icon: Info, label: 'About Us', path: '/about', description: 'Our story' },
      { icon: FileText, label: 'Terms & Conditions', path: '/terms', description: 'Usage terms' },
      { icon: Shield, label: 'Privacy Policy', path: '/privacy', description: 'Data protection' },
    ],
  },
];

export function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const { unreadCount } = useUnreadNotifications();

  // Reopen the More sheet when returning from a sub-page via goBackToMore()
  useEffect(() => {
    if (consumeMoreFlag()) setMenuOpen(true);
  }, [location.pathname]);

  const handleNavClick = (item: NavItem) => {
    if (item.label === 'More') {
      setMenuOpen(true);
    } else {
      setMenuOpen(false);
      navigate(item.path);
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/auth');
  };

  const [showShareSheet, setShowShareSheet] = useState(false);

  const shareUrl = window.location.origin;
  const shareText = 'Check out FinTrack - Your personal finance companion for smarter money management!';

  const handleShare = async () => {
    const shareData = {
      title: 'FinTrack',
      text: shareText,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        setShowShareSheet(true);
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError' && (err as Error).name !== 'NotAllowedError') {
        console.error('Share failed:', err);
        setShowShareSheet(true);
      } else if ((err as Error).name === 'NotAllowedError') {
        setShowShareSheet(true);
      }
    }
  };

  const handleCopyForInstagram = async () => {
    try {
      await navigator.clipboard.writeText(shareText + ' ' + shareUrl);
      toast({ title: 'Copied for Instagram!', description: 'Paste it in Instagram DMs or Stories.' });
      setShowShareSheet(false);
    } catch {
      toast({ title: 'Copy failed', description: 'Please copy manually.', variant: 'destructive' });
    }
  };

  const shareOptions = [
    { label: 'WhatsApp', icon: '💬', url: `https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}` },
    { label: 'Telegram', icon: '✈️', url: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}` },
    { label: 'Facebook', icon: '📘', url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}` },
    { label: 'Instagram', icon: '📸', url: '', action: handleCopyForInstagram },
    { label: 'Email', icon: '📧', url: `mailto:?subject=${encodeURIComponent('Check out FinTrack!')}&body=${encodeURIComponent(shareText + '\n' + shareUrl)}` },
    { label: 'SMS', icon: '💬', url: `sms:?body=${encodeURIComponent(shareText + ' ' + shareUrl)}` },
    { label: 'X (Twitter)', icon: '🐦', url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}` },
    { label: 'LinkedIn', icon: '💼', url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}` },
  ];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({ title: 'Link copied!', description: 'Share link has been copied to clipboard.' });
      setShowShareSheet(false);
    } catch {
      toast({ title: 'Copy failed', description: 'Please copy the link manually.', variant: 'destructive' });
    }
  };

  return (
    <>
      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-xl border-t border-border safe-area-pb">
        <div className="max-w-screen-xl mx-auto px-2">
          <div className="flex items-center justify-around py-2">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              const isHome = item.label === 'Home';

              return (
                <button
                  key={item.label}
                  onClick={() => handleNavClick(item)}
                  className={cn(
                    'nav-item flex-1 max-w-[72px]',
                    isHome ? '' : (isActive ? 'nav-item-active' : 'nav-item-inactive')
                  )}
                >
                  {isHome ? (
                    <div className="w-12 h-12 -mt-6 rounded-full bg-primary flex items-center justify-center shadow-lg shadow-primary/30">
                      <item.icon className="w-6 h-6 text-primary-foreground" />
                    </div>
                  ) : (
                    <div className="relative">
                      <item.icon className={cn('w-5 h-5', isActive && 'text-primary')} />
                      {item.label === 'More' && unreadCount > 0 && (
                        <Badge 
                          variant="destructive" 
                          className="absolute -top-2 -right-2 h-4 min-w-4 px-1 text-[10px] flex items-center justify-center"
                        >
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </Badge>
                      )}
                    </div>
                  )}
                  {!isHome && <span className="text-xs font-medium">{item.label}</span>}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Modern Menu Sheet */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="bottom" className="bg-card border-border rounded-t-3xl max-h-[85vh]">
          <SheetHeader className="pb-4">
            <div className="w-12 h-1.5 bg-muted rounded-full mx-auto mb-4" />
            <SheetTitle className="font-display text-xl text-left">More Options</SheetTitle>
          </SheetHeader>
          
          <ScrollArea className="h-[calc(85vh-120px)]">
            <div className="space-y-6 pb-4">
              {/* Emergency Fund */}
              <button
                onClick={() => { navigate('/emergency-fund'); setMenuOpen(false); }}
                className="w-full flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-br from-destructive/10 to-primary/10 hover:from-destructive/20 hover:to-primary/20 transition-colors text-left border border-destructive/20"
              >
                <div className="w-12 h-12 rounded-xl bg-destructive/15 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-destructive" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">Emergency Fund</p>
                  <p className="text-sm text-muted-foreground">Your safety net savings</p>
                </div>
              </button>

              {/* Import from SMS */}
              <button
                onClick={() => { navigate('/import-sms'); setMenuOpen(false); }}
                className="w-full flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 hover:from-primary/20 hover:to-accent/20 transition-colors text-left border border-primary/20"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
                  <MessageSquareText className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">Import from SMS</p>
                  <p className="text-sm text-muted-foreground">Auto-track bank & UPI alerts (Android)</p>
                </div>
              </button>

              {/* Share Button */}
              <button
                onClick={handleShare}
                className="w-full flex items-center gap-4 p-4 rounded-2xl bg-primary/10 hover:bg-primary/20 transition-colors text-left border border-primary/20"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                  <Share2 className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">Share App</p>
                  <p className="text-sm text-muted-foreground">Invite friends to FinTrack</p>
                </div>
              </button>

              {/* Menu Sections */}
              {menuSections.map((section) => (
                <div key={section.title}>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 px-1">
                    {section.title}
                  </p>
                  <div className="space-y-2">
                    {section.items.map((item) => (
                      <button
                        key={item.path}
                  onClick={() => { setMenuOpen(false); navigate(item.path); }}
                        className="w-full flex items-center gap-4 p-4 rounded-2xl bg-muted/50 hover:bg-muted transition-colors text-left"
                      >
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                          <item.icon className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium">{item.label}</p>
                          <p className="text-sm text-muted-foreground">{item.description}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <Separator className="bg-border" />

              <Button
                variant="ghost"
                onClick={handleLogout}
                className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 p-4 h-auto"
              >
                <LogOut className="w-5 h-5 mr-3" />
                Log Out
              </Button>
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Share Options Sheet */}
      <Sheet open={showShareSheet} onOpenChange={setShowShareSheet}>
        <SheetContent side="bottom" className="bg-card border-border rounded-t-3xl max-h-[60vh]">
          <SheetHeader className="pb-4">
            <div className="w-12 h-1.5 bg-muted rounded-full mx-auto mb-4" />
            <SheetTitle className="font-display text-xl text-left">Share FinTrack</SheetTitle>
          </SheetHeader>
          <div className="grid grid-cols-4 gap-4 pb-4">
            {shareOptions.map((opt) => (
              opt.action ? (
                <button
                  key={opt.label}
                  onClick={opt.action}
                  className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-muted transition-colors"
                >
                  <span className="text-2xl">{opt.icon}</span>
                  <span className="text-xs font-medium text-center">{opt.label}</span>
                </button>
              ) : (
                <a
                  key={opt.label}
                  href={opt.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    setShowShareSheet(false);
                    setMenuOpen(false);
                  }}
                  className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-muted transition-colors"
                >
                  <span className="text-2xl">{opt.icon}</span>
                  <span className="text-xs font-medium text-center">{opt.label}</span>
                </a>
              )
            ))}
            <button
              onClick={handleCopyLink}
              className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-muted transition-colors"
            >
              <span className="text-2xl">🔗</span>
              <span className="text-xs font-medium">Copy Link</span>
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
