import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import ThemeToggler from './ThemeToggler';
import { useAuth } from '../context/AuthContext';
import { BookOpen, GraduationCap, LayoutDashboard, Home as HomeIcon, LogIn, LogOut, UserPlus, WifiOff } from 'lucide-react';

const Layout = ({ children }) => {
  const { user, logout, isOfflineAuth } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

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
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/70 dark:bg-slate-900/70 border-b border-slate-200/50 dark:border-slate-800/50 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2.5 group">
            <div className="bg-primary-600 dark:bg-primary-500 p-2 rounded-xl text-white shadow-md shadow-primary-500/20 group-hover:scale-105 transition-transform duration-300">
              <GraduationCap className="h-6 w-6" />
            </div>
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-primary-600 to-indigo-600 dark:from-primary-400 dark:to-indigo-400 bg-clip-text text-transparent">
              StudyHub
            </span>
          </Link>

          {/* Navigation */}
          <nav className="flex items-center space-x-1 sm:space-x-4">
            <NavLink
              to="/"
              className={({ isActive }) =>
                `px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 flex items-center space-x-1.5 ${
                  isActive
                    ? 'bg-primary-50 text-primary-600 dark:bg-primary-950/40 dark:text-primary-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-350 dark:hover:text-slate-100 hover:bg-slate-100/50 dark:hover:bg-slate-800/30'
                }`
              }
            >
              <HomeIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Home</span>
            </NavLink>

            {user && (
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  `px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 flex items-center space-x-1.5 ${
                    isActive
                      ? 'bg-primary-50 text-primary-600 dark:bg-primary-950/40 dark:text-primary-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-350 dark:hover:text-slate-100 hover:bg-slate-100/50 dark:hover:bg-slate-800/30'
                  }`
                }
              >
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">Dashboard</span>
              </NavLink>
            )}

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-1 sm:mx-2" />

            {user ? (
              <div className="flex items-center space-x-2 sm:space-x-3">
                {/* User Dropdown/Profile Indicator */}
                <div className="flex items-center space-x-2 bg-slate-100 dark:bg-slate-800/50 border border-slate-200/50 dark:border-slate-700/50 pl-2 pr-3 py-1 rounded-xl">
                  <div className="w-7 h-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-center text-base shadow-sm">
                    {getAvatarEmoji(user.avatar)}
                  </div>
                  <span className="hidden md:inline text-xs font-bold truncate max-w-[100px] text-slate-700 dark:text-slate-200">
                    {user.name.split(' ')[0]}
                  </span>
                  {isOfflineAuth && (
                    <WifiOff className="h-3 w-3 text-amber-500" title="Offline Sandbox User" />
                  )}
                </div>

                {/* Logout Button */}
                <button
                  id="logout-btn"
                  onClick={handleLogout}
                  className="p-2.5 rounded-xl bg-slate-200/50 hover:bg-red-50 hover:text-red-600 dark:bg-slate-800/50 dark:hover:bg-red-950/20 dark:hover:text-red-400 text-slate-700 dark:text-slate-200 transition-all duration-300 cursor-pointer border border-slate-300/30 dark:border-slate-700/30 flex items-center justify-center"
                  aria-label="Logout"
                >
                  <LogOut className="h-4.5 w-4.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-1 sm:space-x-2">
                <Link
                  to="/login"
                  className="px-3 py-2 text-sm font-semibold text-slate-650 hover:text-slate-950 dark:text-slate-300 dark:hover:text-slate-50 flex items-center space-x-1"
                >
                  <LogIn className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign In</span>
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-2 text-sm font-semibold bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white rounded-xl shadow-sm transition-all duration-300 flex items-center space-x-1"
                >
                  <UserPlus className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign Up</span>
                </Link>
              </div>
            )}

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-1 sm:mx-2" />

            <ThemeToggler />
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200/50 dark:border-slate-800/50 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between text-sm text-slate-500 dark:text-slate-450 space-y-3 sm:space-y-0">
          <div className="flex items-center space-x-2">
            <BookOpen className="h-4 w-4 text-primary-500" />
            <span className="font-semibold">StudyHub</span>
            <span>&copy; {new Date().getFullYear()} - All rights reserved.</span>
          </div>
          <div className="flex space-x-6">
            <a href="#" className="hover:text-slate-800 dark:hover:text-slate-200 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-slate-800 dark:hover:text-slate-200 transition-colors">Terms of Service</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
