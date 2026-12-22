import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Bookmark,
  Building2,
  Calendar,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  QrCode,
  ShieldCheck,
  Tags,
  Ticket,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { cn, humanizeStatus } from '../../lib/format';
import { BrandMark } from '../common/Shared';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  end?: boolean;
}

function getNavForRole(role: string): NavItem[] {
  switch (role) {
    case 'admin':
      return [
        { label: 'Overview', to: '/admin', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
        { label: 'Clubs & Approvals', to: '/admin/clubs', icon: <Building2 className="h-4 w-4" /> },
        { label: 'Users', to: '/admin/users', icon: <Users className="h-4 w-4" /> },
        { label: 'All Events', to: '/admin/events', icon: <Calendar className="h-4 w-4" /> },
        { label: 'Categories', to: '/admin/categories', icon: <Tags className="h-4 w-4" /> },
        { label: 'Audit Logs', to: '/admin/audit-logs', icon: <ShieldCheck className="h-4 w-4" /> },
        { label: 'Notifications', to: '/notifications', icon: <Bell className="h-4 w-4" /> },
      ];
    case 'club_admin':
    case 'organizer':
      return [
        { label: 'Overview', to: '/club', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
        { label: 'Create Event', to: '/club/events/new', icon: <PlusCircle className="h-4 w-4" /> },
        { label: 'My Club Events', to: '/club/events', icon: <Calendar className="h-4 w-4" />, end: true },
        { label: 'Club Profile', to: '/club/profile', icon: <Building2 className="h-4 w-4" /> },
        { label: 'Analytics', to: '/club/analytics', icon: <BarChart3 className="h-4 w-4" /> },
        { label: 'Notifications', to: '/notifications', icon: <Bell className="h-4 w-4" /> },
        { label: 'Account', to: '/profile', icon: <UserIcon className="h-4 w-4" /> },
      ];
    default:
      return [
        { label: 'My Campus Feed', to: '/student', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
        { label: 'Browse Events', to: '/events', icon: <Calendar className="h-4 w-4" /> },
        { label: 'Clubs', to: '/clubs', icon: <Building2 className="h-4 w-4" /> },
        { label: 'Saved Events', to: '/student/saved', icon: <Bookmark className="h-4 w-4" /> },
        { label: 'My Registrations', to: '/student/registrations', icon: <Ticket className="h-4 w-4" /> },
        { label: 'My QR Passes', to: '/student/qr-passes', icon: <QrCode className="h-4 w-4" /> },
        { label: 'Notifications', to: '/notifications', icon: <Bell className="h-4 w-4" /> },
        { label: 'Profile', to: '/profile', icon: <UserIcon className="h-4 w-4" /> },
      ];
  }
}

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    api
      .get('/notifications?limit=1')
      .then((res) => setUnreadCount(res.data?.data?.unreadCount || 0))
      .catch(() => {});
  }, [user]);

  const navItems = getNavForRole(user?.role || 'student');

  const handleLogout = async () => {
    await logout();
    navigate(user?.role === 'club_admin' ? '/login/club' : '/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B1020] text-slate-300 border-r border-white/10">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <BrandMark light />
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 rounded text-slate-400 hover:bg-white/10"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-3.5 border-b border-white/10">
        <div className="rounded-xl bg-gradient-to-br from-indigo-500/15 to-violet-500/10 border border-indigo-400/20 px-3.5 py-2.5">
          <div className="text-[10px] font-bold uppercase tracking-widest text-[#A5B4FC]">
            {user?.role === 'club_admin' ? 'Club Admin' : humanizeStatus(user?.role || '')} Portal
          </div>
          <div className="text-sm font-semibold text-white truncate mt-0.5">{user?.name}</div>
          <div className="text-xs text-slate-400 truncate">{user?.email}</div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all',
                isActive
                  ? 'bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white font-semibold shadow-md shadow-indigo-500/25'
                  : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
              )
            }
          >
            <span className="flex items-center gap-2.5">
              {item.icon}
              {item.label}
            </span>
            {item.to === '/notifications' && unreadCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1">
        <Link
          to="/events"
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:bg-white/[0.07] hover:text-white transition"
        >
          <Calendar className="h-4 w-4" />
          Campus Event Board
        </Link>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F7FB]">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 max-w-[85vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 h-16 bg-white/85 backdrop-blur-xl border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-semibold text-slate-500">
              VIT-AP Campus &bull; <span className="text-indigo-600">EventPilot</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/notifications"
              className="relative p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
            </Link>
            <Link
              to="/profile"
              className="flex items-center gap-2 rounded-full pl-1 pr-3 py-1 bg-indigo-50/70 border border-indigo-100 hover:border-indigo-300 transition text-xs font-semibold text-[#0F172A]"
            >
              <span className="h-6 w-6 rounded-full bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] text-white flex items-center justify-center text-[11px] font-bold">
                {(user?.name || 'U').charAt(0).toUpperCase()}
              </span>
              <span className="hidden sm:inline max-w-[140px] truncate">{user?.name}</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
