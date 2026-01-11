import { useState, useEffect } from 'react';
import { Smartphone, Monitor, LogOut, Loader2, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface SessionInfo {
  id: string;
  createdAt: Date;
  lastRefreshedAt: Date;
  userAgent: string;
  isCurrent: boolean;
}

export function SessionManagement() {
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showLogoutAllDialog, setShowLogoutAllDialog] = useState(false);

  const loadSessions = async () => {
    setIsLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        // Get current session info
        const currentSession: SessionInfo = {
          id: session.access_token.slice(-8),
          createdAt: new Date(session.user.last_sign_in_at || Date.now()),
          lastRefreshedAt: new Date(),
          userAgent: navigator.userAgent,
          isCurrent: true,
        };
        
        setSessions([currentSession]);
      }
    } catch (error) {
      console.error('Failed to load sessions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleLogoutAll = async () => {
    setIsLoggingOut(true);
    try {
      await supabase.auth.signOut({ scope: 'global' });
      toast({
        title: 'Logged out from all devices',
        description: 'You have been signed out from all sessions.',
      });
      // The auth state change will handle navigation
    } catch (error) {
      toast({
        title: 'Logout failed',
        description: 'Could not sign out from all devices. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoggingOut(false);
      setShowLogoutAllDialog(false);
    }
  };

  const getDeviceIcon = (userAgent: string) => {
    const isMobile = /mobile|android|iphone|ipad/i.test(userAgent);
    return isMobile ? Smartphone : Monitor;
  };

  const getDeviceName = (userAgent: string) => {
    if (/iPhone/i.test(userAgent)) return 'iPhone';
    if (/iPad/i.test(userAgent)) return 'iPad';
    if (/Android/i.test(userAgent)) return 'Android Device';
    if (/Mac/i.test(userAgent)) return 'Mac';
    if (/Windows/i.test(userAgent)) return 'Windows PC';
    if (/Linux/i.test(userAgent)) return 'Linux PC';
    return 'Unknown Device';
  };

  const getBrowserName = (userAgent: string) => {
    if (/Chrome/i.test(userAgent) && !/Edge/i.test(userAgent)) return 'Chrome';
    if (/Firefox/i.test(userAgent)) return 'Firefox';
    if (/Safari/i.test(userAgent) && !/Chrome/i.test(userAgent)) return 'Safari';
    if (/Edge/i.test(userAgent)) return 'Edge';
    if (/Opera|OPR/i.test(userAgent)) return 'Opera';
    return 'Browser';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Monitor className="w-5 h-5 text-primary" />
          <div>
            <h3 className="font-semibold">Active Sessions</h3>
            <p className="text-sm text-muted-foreground">Manage your logged-in devices</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={loadSessions}>
          <RefreshCw className="w-4 h-4" />
        </Button>
      </div>

      <div className="space-y-3">
        {sessions.map((session) => {
          const DeviceIcon = getDeviceIcon(session.userAgent);
          return (
            <div
              key={session.id}
              className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border"
            >
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <DeviceIcon className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium truncate">
                    {getDeviceName(session.userAgent)}
                  </span>
                  {session.isCurrent && (
                    <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">
                      Current
                    </span>
                  )}
                </div>
                <p className="text-sm text-muted-foreground truncate">
                  {getBrowserName(session.userAgent)} • Last active: {format(session.lastRefreshedAt, 'PPp')}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-4 border-t border-border">
        <Button
          variant="destructive"
          onClick={() => setShowLogoutAllDialog(true)}
          disabled={isLoggingOut}
          className="w-full"
        >
          {isLoggingOut ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <LogOut className="w-4 h-4 mr-2" />
          )}
          Sign Out From All Devices
        </Button>
        <p className="text-xs text-muted-foreground text-center mt-2">
          This will sign you out from all devices including this one
        </p>
      </div>

      <AlertDialog open={showLogoutAllDialog} onOpenChange={setShowLogoutAllDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              Sign Out From All Devices?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will immediately sign you out from all devices where you're logged in, 
              including this one. You'll need to sign in again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleLogoutAll}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Sign Out Everywhere
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
