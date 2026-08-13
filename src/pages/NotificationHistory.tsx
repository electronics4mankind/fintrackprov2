import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { goBackToMore } from '@/lib/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bell, Trash2, AlertTriangle, AlertCircle, TrendingUp, Calendar, ArrowLeft } from 'lucide-react';
import { format, parseISO, isToday, isYesterday, isThisWeek } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { CATEGORY_INFO } from '@/types';
import { toast } from '@/hooks/use-toast';
import { RouteSeo } from '@/components/Seo';

export interface NotificationHistoryItem {
  id: string;
  type: 'warning' | 'exceeded' | 'weekly_summary';
  category?: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

const NOTIFICATION_HISTORY_KEY = 'notification_history';

export function getNotificationHistory(): NotificationHistoryItem[] {
  try {
    const stored = localStorage.getItem(NOTIFICATION_HISTORY_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Error reading notification history:', e);
  }
  return [];
}

export function addNotificationToHistory(notification: Omit<NotificationHistoryItem, 'id' | 'timestamp' | 'read'>): void {
  const history = getNotificationHistory();
  const newNotification: NotificationHistoryItem = {
    ...notification,
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    read: false,
  };
  
  // Keep only last 100 notifications
  const updated = [newNotification, ...history].slice(0, 100);
  
  try {
    localStorage.setItem(NOTIFICATION_HISTORY_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Error saving notification history:', e);
  }
}

export function clearNotificationHistory(): void {
  try {
    localStorage.removeItem(NOTIFICATION_HISTORY_KEY);
  } catch (e) {
    console.error('Error clearing notification history:', e);
  }
}

export function markNotificationsAsRead(): void {
  const history = getNotificationHistory();
  const updated = history.map(n => ({ ...n, read: true }));
  try {
    localStorage.setItem(NOTIFICATION_HISTORY_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Error marking notifications as read:', e);
  }
}

function NotificationHistory() {
  const [notifications, setNotifications] = useState<NotificationHistoryItem[]>(getNotificationHistory);
  const [filter, setFilter] = useState<'all' | 'warning' | 'exceeded' | 'weekly_summary'>('all');

  // Mark notifications as read when viewing the page
  useEffect(() => {
    markNotificationsAsRead();
    setNotifications(getNotificationHistory());
  }, []);

  const filteredNotifications = useMemo(() => {
    if (filter === 'all') return notifications;
    return notifications.filter(n => n.type === filter);
  }, [notifications, filter]);

  const groupedNotifications = useMemo(() => {
    const groups: { label: string; items: NotificationHistoryItem[] }[] = [];
    const today: NotificationHistoryItem[] = [];
    const yesterday: NotificationHistoryItem[] = [];
    const thisWeek: NotificationHistoryItem[] = [];
    const older: NotificationHistoryItem[] = [];

    filteredNotifications.forEach(n => {
      const date = parseISO(n.timestamp);
      if (isToday(date)) {
        today.push(n);
      } else if (isYesterday(date)) {
        yesterday.push(n);
      } else if (isThisWeek(date)) {
        thisWeek.push(n);
      } else {
        older.push(n);
      }
    });

    if (today.length > 0) groups.push({ label: 'Today', items: today });
    if (yesterday.length > 0) groups.push({ label: 'Yesterday', items: yesterday });
    if (thisWeek.length > 0) groups.push({ label: 'This Week', items: thisWeek });
    if (older.length > 0) groups.push({ label: 'Earlier', items: older });

    return groups;
  }, [filteredNotifications]);

  const handleClearAll = () => {
    clearNotificationHistory();
    setNotifications([]);
    toast({
      title: '🗑️ History Cleared',
      description: 'All notification history has been deleted.',
    });
  };

  const navigate = useNavigate();

  const getIcon = (type: string) => {
    switch (type) {
      case 'exceeded':
        return <AlertCircle className="w-5 h-5 text-destructive" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'weekly_summary':
        return <TrendingUp className="w-5 h-5 text-primary" />;
      default:
        return <Bell className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'exceeded':
        return <Badge variant="destructive" className="text-xs">Exceeded</Badge>;
      case 'warning':
        return <Badge className="bg-amber-500/20 text-amber-600 hover:bg-amber-500/30 text-xs">Warning</Badge>;
      case 'weekly_summary':
        return <Badge className="bg-primary/20 text-primary hover:bg-primary/30 text-xs">Summary</Badge>;
      default:
        return null;
    }
  };

  return (
    <AppLayout>
      <RouteSeo path="/notifications" />
      <div className="px-4 pt-6 space-y-6 pb-24">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => goBackToMore(navigate)}
            className="shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-display font-bold">Notification History</h1>
            <p className="text-sm text-muted-foreground">View past budget alerts</p>
          </div>
        </div>

        {/* Filter Actions */}
        <div className="flex items-center justify-between">
          <div className="flex gap-2 flex-wrap">
            {(['all', 'warning', 'exceeded', 'weekly_summary'] as const).map((f) => (
              <Button
                key={f}
                variant={filter === f ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter(f)}
                className="capitalize"
              >
                {f === 'weekly_summary' ? 'Summary' : f}
              </Button>
            ))}
          </div>
          {notifications.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Clear
            </Button>
          )}
        </div>

        {/* Notifications List */}
        {groupedNotifications.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <Bell className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-medium text-lg mb-2">No Notifications</h3>
              <p className="text-muted-foreground text-center text-sm">
                Budget alerts and weekly summaries will appear here
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <AnimatePresence mode="popLayout">
              {groupedNotifications.map((group) => (
                <motion.div
                  key={group.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-3"
                >
                  <h3 className="text-sm font-medium text-muted-foreground px-1 flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    {group.label}
                  </h3>
                  <div className="space-y-2">
                    {group.items.map((notification, index) => (
                      <motion.div
                        key={notification.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <Card className={`transition-all ${!notification.read ? 'border-primary/30 bg-primary/5' : ''}`}>
                          <CardContent className="p-4">
                            <div className="flex gap-3">
                              <div className="mt-0.5">
                                {getIcon(notification.type)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2 mb-1">
                                  <h4 className="font-medium text-sm">{notification.title}</h4>
                                  {getTypeBadge(notification.type)}
                                </div>
                                <p className="text-sm text-muted-foreground mb-2">
                                  {notification.message}
                                </p>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <span>{format(parseISO(notification.timestamp), 'MMM d, h:mm a')}</span>
                                  {notification.category && (
                                    <>
                                      <span>•</span>
                                      <span className="capitalize">
                                        {CATEGORY_INFO[notification.category as keyof typeof CATEGORY_INFO]?.label || notification.category}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default NotificationHistory;
