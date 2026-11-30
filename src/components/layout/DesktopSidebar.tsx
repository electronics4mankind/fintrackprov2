import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  CalendarClock,
  FileText,
  HelpCircle,
  Home,
  Info,
  Landmark,
  LogOut,
  MessageSquare,
  PieChart,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Tag,
  Target,
  TrendingDown,
  TrendingUp,
  User,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  SidebarTrigger,
} from '@/components/ui/sidebar';

interface DesktopNavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

const navGroups: { title: string; items: DesktopNavItem[] }[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Home', path: '/dashboard', icon: Home },
      { label: 'Reports', path: '/reports', icon: BarChart3 },
      { label: 'Budgets', path: '/budgets', icon: PieChart },
      { label: 'Search', path: '/search', icon: Search },
    ],
  },
  {
    title: 'Accounts',
    items: [
      { label: 'Emergency Fund', path: '/emergency-fund', icon: ShieldCheck },
      { label: 'Investments', path: '/investments', icon: TrendingUp },
      { label: 'Other Accounts', path: '/other-accounts', icon: Landmark },
    ],
  },
  {
    title: 'Manage',
    items: [
      { label: 'Savings Goals', path: '/savings-goals', icon: Target },
      { label: 'Spending Goals', path: '/spending-goals', icon: TrendingDown },
      { label: 'Upcoming', path: '/upcoming', icon: CalendarClock },
      { label: 'AI Insights', path: '/insights', icon: Sparkles },
      { label: 'Recurring', path: '/recurring', icon: RefreshCw },
      { label: 'Categories', path: '/categories', icon: Tag },
      { label: 'Notifications', path: '/notifications', icon: Bell },
      { label: 'Settings', path: '/settings', icon: Settings },
    ],
  },
  {
    title: 'Support',
    items: [
      { label: 'Help', path: '/help', icon: HelpCircle },
      { label: 'Contact Us', path: '/contact', icon: MessageSquare },
      { label: 'FAQ', path: '/faq', icon: Info },
      { label: 'About Us', path: '/about', icon: Info },
      { label: 'Terms & Conditions', path: '/terms', icon: FileText },
      { label: 'Privacy Policy', path: '/privacy', icon: Shield },
    ],
  },
];

export function DesktopSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useApp();

  const isActive = (path: string) =>
    location.pathname === path ||
    (path !== '/dashboard' && location.pathname.startsWith(`${path}/`));

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="gap-1 px-2 py-3">
        <NavLink
          to="/dashboard"
          aria-label="FinTrack home"
          className="flex min-w-0 items-center gap-2 rounded-md p-1 text-sidebar-foreground hover:bg-sidebar-accent"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Landmark className="size-4" aria-hidden="true" />
          </span>
          <span className="truncate font-display font-semibold group-data-[collapsible=icon]:hidden">FinTrack</span>
        </NavLink>
        <SidebarTrigger className="w-full justify-start px-2 group-data-[collapsible=icon]:justify-center" />
      </SidebarHeader>

      <SidebarContent className="px-1">
        {navGroups.map((group) => (
          <SidebarGroup key={group.title} className="px-1 py-1">
            <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton asChild isActive={isActive(item.path)} tooltip={item.label}>
                      <NavLink to={item.path} end={item.path === '/dashboard'}>
                        <item.icon aria-hidden="true" />
                        <span>{item.label}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-2">
        <SidebarSeparator />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={isActive('/profile')} tooltip="Profile">
              <NavLink to="/profile">
                <User aria-hidden="true" />
                <span className="truncate">{user?.name || 'Profile'}</span>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              tooltip="Log out"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut aria-hidden="true" />
              <span>Log out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}