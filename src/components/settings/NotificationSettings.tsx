import { Bell, BellOff, BellRing } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { usePushNotifications } from '@/hooks/usePushNotifications';

export function NotificationSettings() {
  const { isSupported, isEnabled, permission, requestPermission } = usePushNotifications();

  if (!isSupported) {
    return (
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
            <BellOff className="w-5 h-5 text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium">Push Notifications</p>
            <p className="text-sm text-muted-foreground">Not supported in this browser</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isEnabled ? 'bg-primary/20' : 'bg-muted'}`}>
          {isEnabled ? (
            <BellRing className="w-5 h-5 text-primary" />
          ) : (
            <Bell className="w-5 h-5 text-muted-foreground" />
          )}
        </div>
        <div>
          <p className="font-medium">Push Notifications</p>
          <p className="text-sm text-muted-foreground">
            {isEnabled 
              ? 'Receiving budget alerts & reminders' 
              : permission === 'denied' 
                ? 'Blocked - enable in browser settings'
                : 'Get notified about budgets & recurring'
            }
          </p>
        </div>
      </div>
      {permission !== 'denied' && (
        <Switch
          checked={isEnabled}
          onCheckedChange={() => !isEnabled && requestPermission()}
          disabled={isEnabled}
        />
      )}
    </div>
  );
}
