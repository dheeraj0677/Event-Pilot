import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';
import { BrandMark } from '../common/Shared';
import { BackToTopButton, ScrollProgressBar } from '../common/Motion3D';
import { Button } from '../ui';

export function PublicLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7FB] text-[#0F172A]">
      <ScrollProgressBar />
      <header
        className={`sticky top-0 z-40 transition-colors border-b ${
          isHome
            ? 'bg-[#090D1A]/85 backdrop-blur-xl border-white/10 text-white'
            : 'bg-white/90 backdrop-blur-xl border-slate-200/80 text-[#0F172A]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="EventPilot Home">
            <BrandMark light={isHome} />
          </Link>

          <nav
            className={`hidden md:flex items-center gap-1 p-1 rounded-full border ${
              isHome ? 'bg-white/5 border-white/10' : 'bg-slate-100/80 border-slate-200/70'
            }`}
          >
            {[
              { label: 'Events', to: '/events' },
              { label: 'Clubs', to: '/clubs' },
              { label: 'Verify Certificate', to: '/verify' },
            ].map((item) => {
              const active = location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                    active
                      ? isHome
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'bg-white text-[#4F46E5] shadow-sm'
                      : isHome
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <Link to={getDashboardPathForRole(user.role)}>
                <Button size="sm">Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login/club">
                  <Button
                    variant="ghost"
                    size="sm"
                    className={isHome ? 'text-slate-200 hover:bg-white/10 hover:text-white' : ''}
                  >
                    Club Login
                  </Button>
                </Link>
                <Link to="/login">
                  <Button size="sm">Student Login</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-[#090D1A] text-slate-300 border-t border-white/10 py-14 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between gap-10">
          <div>
            <BrandMark light />
            <p className="text-xs text-slate-400 mt-4 max-w-xs leading-relaxed">
              The central campus event platform for VIT-AP University — discover every club event, register with custom forms, and keep QR passes ready.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-12 text-xs">
            <div className="space-y-2.5">
              <div className="font-bold text-white uppercase tracking-wider text-[11px]">Explore</div>
              <Link to="/events" className="block text-slate-400 hover:text-white transition">All Events</Link>
              <Link to="/clubs" className="block text-slate-400 hover:text-white transition">Clubs Directory</Link>
              <Link to="/verify" className="block text-slate-400 hover:text-white transition">Verify Certificate</Link>
            </div>
            <div className="space-y-2.5">
              <div className="font-bold text-white uppercase tracking-wider text-[11px]">Portals</div>
              <Link to="/login" className="block text-slate-400 hover:text-white transition">Student Login</Link>
              <Link to="/login/club" className="block text-slate-400 hover:text-white transition">Club Admin Login</Link>
              <Link to="/register" className="block text-slate-400 hover:text-white transition">Student Sign Up</Link>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-2 text-[11px] text-slate-500">
          <span>&copy; {new Date().getFullYear()} EventPilot &bull; VIT-AP Campus</span>
          <span>Built for students &amp; verified campus clubs.</span>
        </div>
      </footer>
      <BackToTopButton />
    </div>
  );
}
