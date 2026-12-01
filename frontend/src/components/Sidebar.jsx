import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, BellRing, CalendarDays, FileText, BookOpen, Target, Timer,
  Hourglass, UserCheck, Percent, TrendingUp, Bot, Sparkles, Layers,
  Inbox, Calendar, Flame, Users, Briefcase, ChevronLeft, ChevronRight
} from 'lucide-react';

const Sidebar = ({ collapsed, setCollapsed }) => {
  const menuGroups = [
    {
      group: 'Core',
      items: [
        { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/dashboard/assignments', label: 'Assignments', icon: BellRing },
        { path: '/dashboard/timetable', label: 'Timetable', icon: CalendarDays },
        { path: '/dashboard/goals', label: 'Study Goals', icon: Target },
        { path: '/dashboard/streak', label: 'Study Streak', icon: Flame },
      ]
    },
    {
      group: 'Academics',
      items: [
        { path: '/dashboard/notes', label: 'Notes Manager', icon: FileText },
        { path: '/dashboard/pdf-library', label: 'PDF Library', icon: BookOpen },
        { path: '/dashboard/progress', label: 'Subject Progress', icon: TrendingUp },
      ]
    },
    {
      group: 'Productivity',
      items: [
        { path: '/dashboard/pomodoro', label: 'Pomodoro', icon: Timer },
        { path: '/dashboard/calendar', label: 'Smart Calendar', icon: Calendar },
        { path: '/dashboard/attendance', label: 'Attendance', icon: UserCheck },
        { path: '/dashboard/gpa', label: 'GPA Calculator', icon: Percent },
        { path: '/dashboard/countdown', label: 'Exam Countdown', icon: Hourglass },
      ]
    },
    {
      group: 'AI Tools',
      items: [
        { path: '/dashboard/ai-assistant', label: 'AI Assistant', icon: Bot },
        { path: '/dashboard/ai-quizzes', label: 'Quiz Generator', icon: Sparkles },
        { path: '/dashboard/ai-flashcards', label: 'AI Flashcards', icon: Layers },
      ]
    },
    {
      group: 'Social & Career',
      items: [
        { path: '/dashboard/group-study', label: 'Group Study', icon: Users },
        { path: '/dashboard/career-hub', label: 'Career Hub', icon: Briefcase },
        { path: '/dashboard/notifications', label: 'Notifications', icon: Inbox },
      ]
    }
  ];

  return (
    <aside
      className={`bg-white dark:bg-slate-900 border-r border-slate-200/50 dark:border-slate-800/50 transition-all duration-350 ease-in-out flex flex-col z-40 h-full relative ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Scrollable menu area */}
      <div className="flex-grow overflow-y-auto py-6 px-3 space-y-6 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
        {menuGroups.map((group, groupIdx) => (
          <div key={groupIdx} className="space-y-1.5">
            {!collapsed && (
              <h3 className="px-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                {group.group}
              </h3>
            )}
            
            <div className="space-y-0.5">
              {group.items.map((item, itemIdx) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={itemIdx}
                    to={item.path}
                    end={item.path === '/dashboard'}
                    className={({ isActive }) =>
                      `flex items-center rounded-2xl px-3 py-2.5 text-sm font-medium transition-all duration-200 relative group cursor-pointer ${
                        isActive
                          ? 'bg-primary-50 text-primary-600 dark:bg-primary-950/40 dark:text-primary-400'
                          : 'text-slate-505 text-slate-600 hover:text-slate-900 dark:text-slate-350 dark:hover:text-slate-100 hover:bg-slate-100/50 dark:hover:bg-slate-800/30'
                      }`
                    }
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon className="h-5 w-5 flex-shrink-0" />
                    
                    {!collapsed && (
                      <span className="ml-3 transition-opacity duration-300 truncate">
                        {item.label}
                      </span>
                    )}

                    {/* Tooltip for collapsed state */}
                    {collapsed && (
                      <div className="absolute left-16 bg-slate-950 text-slate-50 text-xs px-2.5 py-1.5 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 font-medium whitespace-nowrap shadow-md z-50">
                        {item.label}
                      </div>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Sidebar Collapse Toggle Footer Button */}
      <div className="p-3 border-t border-slate-200/50 dark:border-slate-800/50 hidden md:block">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full py-2 bg-slate-100 dark:bg-slate-800/50 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-850 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer transition-colors duration-250"
        >
          {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
