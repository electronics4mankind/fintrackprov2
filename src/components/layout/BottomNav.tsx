import { useLocation, useNavigate } from 'react-router-dom';
import { Search, BarChart3, Home, PieChart, MoreHorizontal, Settings, Sparkles, RefreshCw, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/contexts/AppContext';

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

const menuItems = [
  { icon: Settings, label: 'Settings', path: '/settings', description: 'Currency, preferences' },
  { icon: Sparkles, label: 'AI Insights', path: '/insights', description: 'Smart analysis' },
  { icon: RefreshCw, label: 'Recurring', path: '/recurring', description: 'Auto transactions' },
];

export function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNavClick = (item: NavItem) => {
    if (item.label === 'More') {
      setMenuOpen(true);
    } else {
      navigate(item.path);
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/auth');
  };

  return (
    <>
      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-xl border-t border-white/10 safe-area-pb">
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
                    <>
                      <item.icon className={cn('w-5 h-5', isActive && 'text-primary')} />
                      <span className="text-xs font-medium">{item.label}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Modern Menu Sheet */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="bottom" className="bg-card border-white/10 rounded-t-3xl max-h-[70vh]">
          <SheetHeader className="pb-4">
            <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mb-4" />
            <SheetTitle className="font-display text-xl text-left">More Options</SheetTitle>
          </SheetHeader>
          
          <div className="space-y-2">
            {menuItems.map((item) => (
              <button
                key={item.path}
                onClick={() => { navigate(item.path); setMenuOpen(false); }}
                className="w-full flex items-center gap-4 p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-colors text-left"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                  <item.icon className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{item.label}</p>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </div>
              </button>
            ))}
          </div>

          <Separator className="my-4 bg-white/10" />

          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 p-4 h-auto"
          >
            <LogOut className="w-5 h-5 mr-3" />
            Log Out
          </Button>
        </SheetContent>
      </Sheet>
    </>
  );
}
