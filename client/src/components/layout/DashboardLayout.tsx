import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Calendar,
  ClipboardList,
  Gavel,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  QrCode,
  ScanLine,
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
        { label: 'Users', to: '/admin/users', icon: <Users className="h-4 w-4" /> },
        { label: 'Events', to: '/admin/events', icon: <Calendar className="h-4 w-4" /> },
        { label: 'Categories', to: '/admin/categories', icon: <Tags className="h-4 w-4" /> },
        { label: 'Analytics', to: '/admin/analytics', icon: <BarChart3 className="h-4 w-4" /> },
        { label: 'Audit Logs', to: '/admin/audit-logs', icon: <ShieldCheck className="h-4 w-4" /> },
        { label: 'Notifications', to: '/notifications', icon: <Bell className="h-4 w-4" /> },
      ];
    case 'organizer':
      return [
        { label: 'Overview', to: '/organizer', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
        { label: 'Create Event', to: '/organizer/events/new', icon: <PlusCircle className="h-4 w-4" /> },
        { label: 'Manage Events', to: '/organizer/events', icon: <Calendar className="h-4 w-4" />, end: true },
        { label: 'Analytics', to: '/organizer/analytics', icon: <BarChart3 className="h-4 w-4" /> },
        { label: 'Notifications', to: '/notifications', icon: <Bell className="h-4 w-4" /> },
        { label: 'Profile', to: '/profile', icon: <UserIcon className="h-4 w-4" /> },
      ];
    case 'volunteer':
      return [
        { label: 'Overview', to: '/volunteer', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
        { label: 'Assigned Duties', to: '/volunteer/duties', icon: <ClipboardList className="h-4 w-4" /> },
        { label: 'QR Scanner', to: '/volunteer/scanner', icon: <ScanLine className="h-4 w-4" /> },
        { label: 'Check-In Activity', to: '/volunteer/activity', icon: <Activity className="h-4 w-4" /> },
        { label: 'Notifications', to: '/notifications', icon: <Bell className="h-4 w-4" /> },
        { label: 'Profile', to: '/profile', icon: <UserIcon className="h-4 w-4" /> },
      ];
    case 'judge':
      return [
        { label: 'Overview', to: '/judge', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
        { label: 'Assigned Events', to: '/judge/events', icon: <Gavel className="h-4 w-4" /> },
        { label: 'Scoring History', to: '/judge/history', icon: <Award className="h-4 w-4" /> },
        { label: 'Notifications', to: '/notifications', icon: <Bell className="h-4 w-4" /> },
        { label: 'Profile', to: '/profile', icon: <UserIcon className="h-4 w-4" /> },
      ];
    default:
      return [
        { label: 'Dashboard', to: '/student', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
        { label: 'Discover Events', to: '/events', icon: <Calendar className="h-4 w-4" /> },
        { label: 'My Registrations', to: '/student/registrations', icon: <Ticket className="h-4 w-4" /> },
        { label: 'My QR Passes', to: '/student/qr-passes', icon: <QrCode className="h-4 w-4" /> },
        { label: 'Teams', to: '/student/teams', icon: <Users className="h-4 w-4" /> },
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
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B0A08] border-r-[1.5px] border-[#2E2A24] text-[#D4C5A8]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#24211D]">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <BrandMark light />
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 text-[#B5AB9A] hover:text-white"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-[#24211D]">
        <div className="bg-[#1A1815] border border-[#332F29] px-3 py-2.5">
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#E6A91A]">
            {humanizeStatus(user?.role || '')} Desk
          </div>
          <div className="text-sm font-bold text-[#F4EEE2] truncate mt-0.5">{user?.name}</div>
          <div className="font-mono text-[11px] text-[#8A8072] truncate">{user?.email}</div>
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
                'flex items-center justify-between px-3 py-2.5 rounded-sm font-mono text-xs font-semibold uppercase tracking-wider transition',
                isActive
                  ? 'bg-[#D9381E] text-[#FAF6EE] border border-[#0B0A08] shadow-[3px_3px_0_0_#E6A91A]'
                  : 'text-[#B5AB9A] border border-transparent hover:bg-[#1A1815] hover:text-[#F4EEE2]'
              )
            }
          >
            <span className="flex items-center gap-2.5">
              {item.icon}
              {item.label}
            </span>
            {item.to === '/notifications' && unreadCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#E6A91A] text-[#11100E] tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-[#24211D] space-y-1">
        <Link
          to="/events"
          className="flex items-center gap-2.5 px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B5AB9A] hover:bg-[#1A1815] hover:text-white"
        >
          <Calendar className="h-4 w-4" />
          Public Catalog
        </Link>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FCA5A5] hover:bg-[#42130C] transition"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#11100E] print-grain">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/80" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 max-w-[85vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 h-16 bg-[#11100E]/95 backdrop-blur border-b-[1.5px] border-[#2E2A24] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-[#F4EEE2] hover:bg-[#24211D]"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B5AB9A]">
              EventPilot // {humanizeStatus(user?.role || '')}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/notifications"
              className="relative p-2 text-[#F4EEE2] hover:bg-[#24211D]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-[#D9381E]" />
              )}
            </Link>
            <Link
              to="/profile"
              className="flex items-center gap-2 border border-[#3E3932] bg-[#1A1815] pl-1 pr-3 py-1 hover:border-[#E6A91A] transition text-xs font-medium text-[#F4EEE2]"
            >
              <span className="h-6 w-6 bg-[#E6A91A] text-[#11100E] flex items-center justify-center font-poster text-xs">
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
