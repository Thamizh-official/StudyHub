import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Bell, Calendar, Hourglass, CheckCircle2, Flame,
  AlertCircle, Check, Trash2, ShieldAlert, Sparkles
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/notifications';

const SmartNotifications = () => {
  const { token } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Fetch Notifications
  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to retrieve notification records');
      const json = await res.json();
      setNotifications(json.data || []);
      setError(null);
      setIsOfflineMode(false);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-notifications');
      if (stored) {
        setNotifications(JSON.parse(stored));
      } else {
        const initialMock = [
          {
            _id: 'mock-notif-1',
            type: 'assignment',
            message: 'Reminder: Assignment "React Hooks Guide" is due soon!',
            read: false,
            createdAt: new Date().toISOString(),
          },
          {
            _id: 'mock-notif-2',
            type: 'streak',
            message: "Congratulations! You have reached an 8-day Study Streak! Keep it up! 🏆",
            read: true,
            createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
          },
        ];
        setNotifications(initialMock);
        localStorage.setItem('studyhub-mock-notifications', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading cached alert logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchNotifications();
    }
  }, [token]);

  // Mark Single Notification as Read
  const handleMarkRead = async (id) => {
    const updated = notifications.map((n) => (n._id === id ? { ...n, read: true } : n));
    setNotifications(updated);
    localStorage.setItem('studyhub-mock-notifications', JSON.stringify(updated));

    if (isOfflineMode || id.startsWith('mock-')) return;

    try {
      await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  // Mark All Notifications as Read
  const handleMarkAllRead = async () => {
    const updated = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(updated);
    localStorage.setItem('studyhub-mock-notifications', JSON.stringify(updated));

    if (isOfflineMode) return;

    try {
      await fetch(API_URL, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (err) {
      console.error('Failed to mark all read', err);
    }
  };

  // Delete Single Notification Log
  const handleDeleteNotification = async (id) => {
    const updated = notifications.filter((n) => n._id !== id);
    setNotifications(updated);
    localStorage.setItem('studyhub-mock-notifications', JSON.stringify(updated));

    if (isOfflineMode || id.startsWith('mock-')) return;

    try {
      await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (err) {
      console.error('Failed to delete notification', err);
    }
  };

  // Get type-specific styling & icon
  const getNotificationIcon = (type) => {
    switch (type) {
      case 'assignment':
        return {
          icon: <Calendar className="h-5 w-5 text-blue-500" />,
          bgColor: 'bg-blue-50/20 dark:bg-blue-950/20',
          label: 'Assignment',
        };
      case 'exam':
        return {
          icon: <Hourglass className="h-5 w-5 text-red-500" />,
          bgColor: 'bg-red-50/25 dark:bg-red-950/20',
          label: 'Exam Alert',
        };
      case 'attendance':
        return {
          icon: <ShieldAlert className="h-5 w-5 text-amber-500" />,
          bgColor: 'bg-amber-50/15 dark:bg-amber-955/20',
          label: 'Attendance',
        };
      case 'streak':
        return {
          icon: <Flame className="h-5 w-5 text-orange-500" />,
          bgColor: 'bg-orange-50/20 dark:bg-orange-950/20',
          label: 'Milestone',
        };
      default:
        return {
          icon: <Bell className="h-5 w-5 text-slate-500" />,
          bgColor: 'bg-slate-50/50 dark:bg-slate-855/20',
          label: 'Notification',
        };
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6 py-2">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <Bell className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Smart Notifications</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Stay alerted on upcoming deadlines, exams, streak milestones, and attendance warning indicators.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-750 text-white font-bold rounded-2xl text-xs transition-colors cursor-pointer border border-transparent shadow-sm"
            >
              Mark All Read
            </button>
          )}

          {isOfflineMode && (
            <span className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 rounded-xl text-xs font-bold">
              Local Alerts
            </span>
          )}
        </div>
      </div>

      {/* Main notifications workspace */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-6 rounded-3xl shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-805 pb-3">
          <h2 className="text-base font-bold flex items-center space-x-2">
            <Sparkles className="h-5 w-5 text-indigo-500" />
            <span>Alerts Feed Logs</span>
          </h2>

          <span className="text-xs font-bold text-slate-500 bg-slate-100 dark:bg-slate-850 px-2.5 py-1 rounded-xl">
            {unreadCount} Unread Alerts
          </span>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-655 dark:text-red-400 rounded-xl text-xs flex items-center space-x-2">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="text-center py-16 animate-pulse">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
            <p className="mt-4 text-slate-550 text-sm">Opening mailbox registers...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-16 space-y-4">
            <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
            <div>
              <p className="font-bold text-slate-700 dark:text-slate-350">Your inbox is clear!</p>
              <p className="text-slate-500 dark:text-slate-450 text-xs mt-0.5">We will notify you when deadlines or warnings trigger.</p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/50 max-h-[500px] overflow-y-auto pr-1">
            {notifications.map((n) => {
              const { icon, bgColor, label } = getNotificationIcon(n.type);
              return (
                <div
                  key={n._id}
                  className={`py-4 flex items-start justify-between gap-4 group transition-colors px-2 rounded-xl hover:bg-slate-50/50 dark:hover:bg-slate-950/20 ${
                    !n.read ? 'bg-primary-50/10 dark:bg-primary-950/5 font-semibold' : ''
                  }`}
                >
                  <div className="flex items-start space-x-4">
                    {/* Icon tag bubble */}
                    <div className={`p-2.5 rounded-2xl shrink-0 ${bgColor}`}>
                      {icon}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-slate-800 dark:text-slate-200">{n.message}</span>
                        {!n.read && (
                          <span className="h-2 w-2 bg-primary-500 rounded-full shrink-0 animate-ping" />
                        )}
                      </div>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                        {label} &bull; {new Date(n.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    {!n.read && (
                      <button
                        onClick={() => handleMarkRead(n._id)}
                        className="p-1.5 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded-lg transition-colors border-0 bg-transparent cursor-pointer"
                        title="Mark as Read"
                      >
                        <Check className="h-4.5 w-4.5" />
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteNotification(n._id)}
                      className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-colors border-0 bg-transparent cursor-pointer"
                      title="Delete alert"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default SmartNotifications;
