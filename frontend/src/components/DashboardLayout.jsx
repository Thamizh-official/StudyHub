import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const DashboardLayout = () => {
  // Desktop sidebar collapse state
  const [collapsed, setCollapsed] = useState(() => {
    const val = localStorage.getItem('studyhub-sidebar-collapsed');
    return val === 'true';
  });

  // Mobile sidebar visibility state
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('studyhub-sidebar-collapsed', collapsed);
  }, [collapsed]);

  const toggleMobileSidebar = () => {
    setMobileOpen(!mobileOpen);
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300">
      {/* Top Navbar */}
      <Navbar toggleMobileSidebar={toggleMobileSidebar} />

      {/* Main Workspace */}
      <div className="flex-grow flex overflow-hidden relative">
        {/* Desktop Sidebar (inline, hidden on small screens) */}
        <div className="hidden md:block h-full">
          <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
        </div>

        {/* Mobile Sidebar (drawer overlay) */}
        {mobileOpen && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 md:hidden"
              onClick={() => setMobileOpen(false)}
            />
            {/* Sliding Drawer */}
            <div className="fixed top-16 bottom-0 left-0 w-64 bg-white dark:bg-slate-900 z-50 md:hidden shadow-2xl animate-in slide-in-from-left duration-300">
              <Sidebar collapsed={false} setCollapsed={() => {}} />
            </div>
          </>
        )}

        {/* Main Content Pane */}
        <main className="flex-grow overflow-y-auto p-4 sm:p-6 lg:p-8 h-full bg-slate-50/50 dark:bg-slate-950/20">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
