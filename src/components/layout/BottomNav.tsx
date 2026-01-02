import { useLocation, useNavigate } from 'react-router-dom';
import { Search, BookOpen, Home, LayoutDashboard, Menu, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
}

const navItems: NavItem[] = [
  { icon: Search, label: 'Search', path: '/search' },
  { icon: BookOpen, label: 'Reports', path: '/reports' },
  { icon: Home, label: 'Home', path: '/dashboard' },
  { icon: LayoutDashboard, label: 'Budgets', path: '/budgets' },
  { icon: Menu, label: 'Menu', path: '/menu' },
];

export function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNavClick = (item: NavItem) => {
    if (item.label === 'Menu') {
      setMenuOpen(true);
    } else {
      navigate(item.path);
    }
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

      {/* Menu Sheet */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="right" className="w-[280px] bg-card border-white/10">
          <div className="flex flex-col gap-4 mt-8">
            <h3 className="text-lg font-display font-semibold">Menu</h3>
            
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => { navigate('/settings'); setMenuOpen(false); }}
            >
              Settings
            </Button>
            
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => { navigate('/insights'); setMenuOpen(false); }}
            >
              AI Insights
            </Button>
            
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => { navigate('/recurring'); setMenuOpen(false); }}
            >
              Recurring Transactions
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
