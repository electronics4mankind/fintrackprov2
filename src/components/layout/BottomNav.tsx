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
  TrendingUp,
  ShieldCheck,
  Landmark,
  MessageSquareText,
  Tag,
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

const leftItems: NavItem[] = [
  { icon: Search, label: 'Search', path: '/search' },
  { icon: BarChart3, label: 'Reports', path: '/reports' },
];
const rightItems: NavItem[] = [
  { icon: PieChart, label: 'Budgets', path: '/budgets' },
  { icon: MoreHorizontal, label: 'More', path: '/menu' },
];
const homeItem: NavItem = { icon: Home, label: 'Home', path: '/dashboard' };

const menuSections = [
  {
    title: 'Features',
    items: [
      { icon: Settings, label: 'Settings', path: '/settings', description: 'Currency, preferences' },
      { icon: Tag, label: 'Categories', path: '/categories', description: 'Add & rename your own categories' },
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
  const [showShareSheet, setShowShareSheet] = useState(false);
  const { unreadCount } = useUnreadNotifications();

  useEffect(() => {
    if (consumeMoreFlag()) setMenuOpen(true);
  }, [location.pathname]);

  const handleNav = (item: NavItem) => {
    if (item.label === 'More') setMenuOpen(true);
    else {
      setMenuOpen(false);
      navigate(item.path);
    }
  };

  const isActive = (p: string) => location.pathname === p;
  const homeActive = isActive('/dashboard');

  const NavButton = ({ item }: { item: NavItem }) => {
    const active = isActive(item.path);
    return (
      <button
        onClick={() => handleNav(item)}
        className="flex-1 flex flex-col items-center justify-center gap-1 py-2 min-w-0"
      >
        <div className="relative">
          <item.icon className={cn('w-6 h-6', active ? 'text-foreground' : 'text-foreground/70')} strokeWidth={active ? 2.4 : 2} />
          {item.label === 'More' && unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-2 -right-2 h-4 min-w-4 px-1 text-[10px] flex items-center justify-center"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </div>
        <span className={cn('text-[13px] font-medium', active ? 'text-foreground' : 'text-foreground/70')}>
          {item.label}
        </span>
      </button>
    );
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/auth');
  };

  const shareUrl = window.location.origin;
  const shareText = 'Check out FinTrack - Your personal finance companion for smarter money management!';

  const handleShare = async () => {
    const shareData = { title: 'FinTrack', text: shareText, url: shareUrl };
    try {
      if (navigator.share) await navigator.share(shareData);
      else setShowShareSheet(true);
    } catch (err) {
      const name = (err as Error).name;
      if (name !== 'AbortError' && name !== 'NotAllowedError') setShowShareSheet(true);
      else if (name === 'NotAllowedError') setShowShareSheet(true);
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

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({ title: 'Link copied!', description: 'Share link has been copied to clipboard.' });
      setShowShareSheet(false);
    } catch {
      toast({ title: 'Copy failed', description: 'Please copy the link manually.', variant: 'destructive' });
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

  return (
    <>
      {/* Bottom Nav — dark bar with raised center Home button */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 safe-area-pb pointer-events-none lg:hidden">
        <div className="relative max-w-screen-xl mx-auto pointer-events-auto">
          {/* Bar — follows the active theme */}
          <div className="mx-0 bg-card text-card-foreground border-t border-border/60 shadow-[0_-4px_20px_hsl(var(--foreground)/0.12)]">
            {/* Rainbow running light on the top edge only */}
            <div className="nav-runline" aria-hidden />
            <div className="flex items-end justify-between px-2 pt-2 pb-2">
              {/* Left group */}
              <div className="flex flex-1 justify-around">
                {leftItems.map((item) => (
                  <NavButton key={item.label} item={item} />
                ))}
              </div>

              {/* Center spacer for the raised Home button */}
              <div className="w-20 shrink-0" aria-hidden />

              {/* Right group */}
              <div className="flex flex-1 justify-around">
                {rightItems.map((item) => (
                  <NavButton key={item.label} item={item} />
                ))}
              </div>
            </div>
          </div>


          {/* Raised Home button */}
          <button
            onClick={() => handleNav(homeItem)}
            aria-label="Home"
            className={cn(
              'absolute left-1/2 -translate-x-1/2 -top-6',
              'w-16 h-16 rounded-full flex items-center justify-center',
              'bg-primary shadow-lg shadow-primary/40 ring-4 ring-card',
              'transition-transform active:scale-95',
              homeActive && 'scale-105',
            )}
          >
            <Home className="w-7 h-7 text-primary-foreground" strokeWidth={2.4} />
          </button>
          <span className="absolute left-1/2 -translate-x-1/2 bottom-1 text-[13px] font-semibold text-foreground pointer-events-none">
            Home
          </span>

        </div>
      </nav>

      {/* More sheet */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="bottom" className="bg-card border-border rounded-t-3xl max-h-[85vh]">
          <SheetHeader className="pb-4">
            <div className="w-12 h-1.5 bg-muted rounded-full mx-auto mb-4" />
            <SheetTitle className="font-display text-xl text-left">More Options</SheetTitle>
          </SheetHeader>
          <ScrollArea className="h-[calc(85vh-120px)]">
            <div className="space-y-6 pb-4">
              <button
                onClick={() => { navigate('/emergency-fund'); setMenuOpen(false); }}
                className="w-full flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-br from-destructive/10 to-primary/10 hover:from-destructive/20 hover:to-primary/20 text-left border border-destructive/20"
              >
                <div className="w-12 h-12 rounded-xl bg-destructive/15 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-destructive" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">Emergency Fund</p>
                  <p className="text-sm text-muted-foreground">Your safety net savings</p>
                </div>
              </button>
              <button
                onClick={() => { navigate('/investments'); setMenuOpen(false); }}
                className="w-full flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 hover:from-primary/20 hover:to-accent/20 text-left border border-primary/20"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">Investments</p>
                  <p className="text-sm text-muted-foreground">Track your portfolio and contributions</p>
                </div>
              </button>
              <button
                onClick={() => { navigate('/other-accounts'); setMenuOpen(false); }}
                className="w-full flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-br from-accent/10 to-primary/10 hover:from-accent/20 hover:to-primary/20 text-left border border-primary/20"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
                  <Landmark className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">Other Accounts</p>
                  <p className="text-sm text-muted-foreground">Separate bank accounts & balances</p>
                </div>
              </button>
              <button
                onClick={() => { navigate('/import-sms'); setMenuOpen(false); }}
                className="w-full flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 hover:from-primary/20 hover:to-accent/20 text-left border border-primary/20"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
                  <MessageSquareText className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">Import from SMS</p>
                  <p className="text-sm text-muted-foreground">Auto-track bank & UPI alerts (Android)</p>
                </div>
              </button>
              <button
                onClick={handleShare}
                className="w-full flex items-center gap-4 p-4 rounded-2xl bg-primary/10 hover:bg-primary/20 text-left border border-primary/20"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                  <Share2 className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">Share App</p>
                  <p className="text-sm text-muted-foreground">Invite friends to FinTrack</p>
                </div>
              </button>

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
                        className="w-full flex items-center gap-4 p-4 rounded-2xl bg-muted/50 hover:bg-muted text-left"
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

      {/* Share Sheet */}
      <Sheet open={showShareSheet} onOpenChange={setShowShareSheet}>
        <SheetContent side="bottom" className="bg-card border-border rounded-t-3xl max-h-[60vh]">
          <SheetHeader className="pb-4">
            <div className="w-12 h-1.5 bg-muted rounded-full mx-auto mb-4" />
            <SheetTitle className="font-display text-xl text-left">Share FinTrack</SheetTitle>
          </SheetHeader>
          <div className="grid grid-cols-4 gap-4 pb-4">
            {shareOptions.map((opt) =>
              opt.action ? (
                <button
                  key={opt.label}
                  onClick={opt.action}
                  className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-muted"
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
                  onClick={() => { setShowShareSheet(false); setMenuOpen(false); }}
                  className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-muted"
                >
                  <span className="text-2xl">{opt.icon}</span>
                  <span className="text-xs font-medium text-center">{opt.label}</span>
                </a>
              ),
            )}
            <button
              onClick={handleCopyLink}
              className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-muted"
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
