import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ThemeToggler from './ThemeToggler';
import { useAuth } from '../context/AuthContext';
import { Menu, LogOut, GraduationCap, WifiOff, ChevronDown, User, Bell, Check, Trash2 } from 'lucide-react';

const Navbar = ({ toggleMobileSidebar }) => {
  const { user, logout, token, isOfflineAuth } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setNotifications(json.data || []);
      }
    } catch (err) {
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
        ];
        setNotifications(initialMock);
        localStorage.setItem('studyhub-mock-notifications', JSON.stringify(initialMock));
      }
    }
  };

  useEffect(() => {
    if (token) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [token]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleMarkRead = async (id) => {
    // Optimistic UI update
    const updated = notifications.map((n) => (n._id === id ? { ...n, read: true } : n));
    setNotifications(updated);
    localStorage.setItem('studyhub-mock-notifications', JSON.stringify(updated));

    if (!id.startsWith('mock-')) {
      try {
        await fetch(`http://localhost:5000/api/notifications/${id}`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (err) {
        console.error('Failed to mark read', err);
      }
    }
  };

  const handleMarkAllRead = async () => {
    const updated = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(updated);
    localStorage.setItem('studyhub-mock-notifications', JSON.stringify(updated));

    try {
      await fetch('http://localhost:5000/api/notifications', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (err) {
      console.error('Failed to mark all read', err);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getAvatarEmoji = (av) => {
    switch (av) {
      case 'avatar-1.png': return '🎓';
      case 'avatar-2.png': return '💻';
      case 'avatar-3.png': return '🚀';
      case 'avatar-4.png': return '🎨';
      case 'avatar-5.png': return '⚡';
      default: return '👤';
    }
  };

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-50 transition-colors duration-300">
      {/* Left section: Collapse menu + Brand */}
      <div className="flex items-center space-x-3">
        <button
          onClick={toggleMobileSidebar}
          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 rounded-xl cursor-pointer"
          aria-label="Toggle Navigation Menu"
        >
          <Menu className="h-5.5 w-5.5" />
        </button>

        <Link to="/dashboard" className="flex items-center space-x-2">
          <div className="bg-primary-600 dark:bg-primary-500 p-1.5 rounded-lg text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-primary-600 to-indigo-600 dark:from-primary-400 dark:to-indigo-400 bg-clip-text text-transparent">
            StudyHub
          </span>
        </Link>
      </div>

      {/* Right section: Theme toggler + Notification Bell + User dropdown */}
      <div className="flex items-center space-x-3">
        {/* Offline indicator */}
        {isOfflineAuth && (
          <div className="flex items-center space-x-1 px-2.5 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 rounded-xl text-[10px] font-bold">
            <WifiOff className="h-3 w-3" />
            <span className="hidden sm:inline">Offline Mode</span>
          </div>
        )}

        <ThemeToggler />

        {/* Notification Bell Dropdown */}
        <div className="relative">
          <button
            onClick={() => setBellOpen(!bellOpen)}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-550 dark:text-slate-405 hover:text-slate-855 dark:hover:text-slate-205 rounded-xl cursor-pointer relative focus:outline-none border-0 bg-transparent"
          >
            <Bell className="h-5.5 w-5.5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 h-4 w-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setBellOpen(false)} />
              
              <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2.5xl shadow-xl z-50 py-3 px-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-805 pb-2">
                  <h4 className="text-xs font-extrabold text-slate-850 dark:text-slate-105">Notifications</h4>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-[9px] font-bold text-primary-600 dark:text-primary-400 hover:underline border-0 bg-transparent cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-1">
                  {notifications.slice(0, 5).map((n) => (
                    <div
                      key={n._id}
                      onClick={() => handleMarkRead(n._id)}
                      className={`p-2.5 rounded-xl text-[10px] leading-relaxed cursor-pointer transition-colors relative flex items-start gap-2 ${
                        n.read
                          ? 'bg-slate-50/50 dark:bg-slate-950/20 text-slate-455'
                          : 'bg-primary-50/15 dark:bg-primary-950/10 text-slate-800 dark:text-slate-100 font-semibold border-l-2 border-primary-500'
                      }`}
                    >
                      <div className="flex-grow">{n.message}</div>
                      {!n.read && (
                        <div className="w-1.5 h-1.5 bg-primary-500 rounded-full shrink-0 mt-1" />
                      )}
                    </div>
                  ))}

                  {notifications.length === 0 && (
                    <p className="text-[10px] text-slate-400 text-center py-4 italic">No notifications yet.</p>
                  )}
                </div>

                <Link
                  to="/dashboard/notifications"
                  onClick={() => setBellOpen(false)}
                  className="block text-center text-[10px] font-extrabold text-primary-600 dark:text-primary-450 hover:underline border-t border-slate-100 dark:border-slate-805 pt-2"
                >
                  View All Notifications
                </Link>
              </div>
            </>
          )}
        </div>

        <div className="h-6 w-px bg-slate-200 dark:bg-slate-800" />

        {/* User Dropdown */}
        {user && (
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center space-x-2 p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all duration-200 focus:outline-none cursor-pointer border border-transparent hover:border-slate-200/50 dark:hover:border-slate-700/50"
            >
              <div className="w-8 h-8 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg flex items-center justify-center text-lg shadow-sm">
                {getAvatarEmoji(user.avatar)}
              </div>
              <span className="hidden sm:inline text-xs font-bold text-slate-700 dark:text-slate-350">
                {user.name}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {dropdownOpen && (
              <>
                {/* Overlay to close dropdown */}
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setDropdownOpen(false)}
                />

                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-xl z-50 py-1.5">
                  <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800/50">
                    <p className="text-xs font-bold text-slate-850 dark:text-slate-100 truncate">{user.name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
                  </div>

                  <Link
                    to="/dashboard"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center space-x-2 px-4 py-2 text-xs font-medium text-slate-650 hover:bg-slate-100 dark:text-slate-350 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <User className="h-4 w-4 text-slate-400" />
                    <span>Workspace Hub</span>
                  </Link>

                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center space-x-2 px-4 py-2 text-xs font-semibold text-red-650 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/20 transition-colors border-0 text-left cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 text-red-400" />
                    <span>Logout</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
