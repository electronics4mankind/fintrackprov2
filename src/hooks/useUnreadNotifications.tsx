import { useState, useEffect, useCallback } from 'react';

export interface StoredNotification {
  id: string;
  type: 'warning' | 'exceeded' | 'weekly_summary';
  title: string;
  message: string;
  category?: string;
  timestamp: string;
  read: boolean;
}

const NOTIFICATIONS_STORAGE_KEY = 'fintrack_notification_history';

export function useUnreadNotifications() {
  const [unreadCount, setUnreadCount] = useState(0);

  const calculateUnreadCount = useCallback(() => {
    try {
      const stored = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
      if (stored) {
        const notifications: StoredNotification[] = JSON.parse(stored);
        const unread = notifications.filter(n => !n.read).length;
        setUnreadCount(unread);
      } else {
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Error calculating unread count:', error);
      setUnreadCount(0);
    }
  }, []);

  useEffect(() => {
    // Calculate initial count
    calculateUnreadCount();

    // Listen for storage changes (when notifications are added or marked as read)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === NOTIFICATIONS_STORAGE_KEY) {
        calculateUnreadCount();
      }
    };

    // Custom event for same-tab updates
    const handleCustomEvent = () => {
      calculateUnreadCount();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('notificationsUpdated', handleCustomEvent);

    // Poll every few seconds as backup (for same-tab updates)
    const interval = setInterval(calculateUnreadCount, 3000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('notificationsUpdated', handleCustomEvent);
      clearInterval(interval);
    };
  }, [calculateUnreadCount]);

  return { unreadCount, refreshCount: calculateUnreadCount };
}
