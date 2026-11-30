import { ReactNode } from 'react';
import { BottomNav } from './BottomNav';
import { useApp } from '@/contexts/AppContext';
import { Navigate } from 'react-router-dom';
import { useRecurringTransactions } from '@/hooks/useRecurringTransactions';
import { useRecurringEmailReminders } from '@/hooks/useRecurringEmailReminders';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { DesktopSidebar } from './DesktopSidebar';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { isAuthenticated, isLoading } = useApp();

  useRecurringTransactions();
  useRecurringEmailReminders();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="min-h-screen bg-background">
      <SidebarProvider defaultOpen>
        <div className="flex min-h-svh w-full">
          <DesktopSidebar />
          <SidebarInset className="min-w-0 pb-24 md:pb-0">
            {children}
          </SidebarInset>
        </div>
        <div className="md:hidden">
          <BottomNav />
        </div>
      </SidebarProvider>
    </div>
  );
}
