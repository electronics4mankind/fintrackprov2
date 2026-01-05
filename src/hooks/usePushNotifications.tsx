import { useEffect, useCallback, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { toast } from '@/hooks/use-toast';

export function usePushNotifications() {
  const { session } = useApp();
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');

  useEffect(() => {
    if ('Notification' in window) {
      setIsSupported(true);
      setPermission(Notification.permission);
    }
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!isSupported) {
      toast({
        title: '❌ Not Supported',
        description: 'Push notifications are not supported in this browser.',
        variant: 'destructive',
      });
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      
      if (result === 'granted') {
        toast({
          title: '🔔 Notifications Enabled',
          description: 'You will now receive budget alerts and reminders.',
        });
        return true;
      } else if (result === 'denied') {
        toast({
          title: '🔕 Notifications Blocked',
          description: 'Enable notifications in your browser settings.',
          variant: 'destructive',
        });
        return false;
      }
      return false;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }, [isSupported]);

  const sendNotification = useCallback((title: string, options?: NotificationOptions) => {
    if (!isSupported || permission !== 'granted') {
      return null;
    }

    try {
      const notification = new Notification(title, {
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        ...options,
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      return notification;
    } catch (error) {
      console.error('Error sending notification:', error);
      return null;
    }
  }, [isSupported, permission]);

  const sendBudgetAlert = useCallback((category: string, percentage: number, exceeded: boolean) => {
    const title = exceeded 
      ? `🚨 Budget Exceeded: ${category}` 
      : `⚠️ Budget Warning: ${category}`;
    
    const body = exceeded
      ? `You've exceeded your ${category} budget by ${(percentage - 100).toFixed(0)}%`
      : `You've used ${percentage.toFixed(0)}% of your ${category} budget`;

    return sendNotification(title, { body, tag: `budget-${category}` });
  }, [sendNotification]);

  const sendRecurringReminder = useCallback((description: string, amount: string, dueDate: string) => {
    return sendNotification(`📅 Upcoming: ${description}`, {
      body: `${amount} due on ${dueDate}`,
      tag: `recurring-${description}`,
    });
  }, [sendNotification]);

  return {
    isSupported,
    permission,
    isEnabled: permission === 'granted',
    requestPermission,
    sendNotification,
    sendBudgetAlert,
    sendRecurringReminder,
  };
}
