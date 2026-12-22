import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';
import { BrandMark } from '../common/Shared';
import { Button } from '../ui';

export function PublicLayout() {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-obsidian-900 text-slate-200">
      <header className="sticky top-0 z-40 bg-obsidian-950/75 backdrop-blur-xl border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="EventPilot Home">
            <BrandMark light />
          </Link>

          <nav className="hidden md:flex items-center gap-1 rounded-full bg-white/[0.04] border border-white/[0.08] px-2 py-1 text-xs font-medium text-slate-300">
            <Link
              to="/events"
              className={`px-3.5 py-1.5 rounded-full transition ${
                location.pathname.startsWith('/events')
                  ? 'bg-cyan-400/15 text-cyan-300 font-semibold'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              Discover Events
            </Link>
            <Link
              to="/verify"
              className={`px-3.5 py-1.5 rounded-full transition ${
                location.pathname.startsWith('/verify')
                  ? 'bg-cyan-400/15 text-cyan-300 font-semibold'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              Verify Certificate
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link to={getDashboardPathForRole(user.role)}>
                <Button size="sm">Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-white/[0.08] bg-obsidian-950/90 py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between gap-8">
          <div>
            <BrandMark light />
            <p className="text-xs text-slate-400 mt-4 max-w-xs leading-relaxed">
              Modern event infrastructure for campus operations, atomic capacity control, encrypted QR check-ins, and transparent judging.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-10 text-xs text-slate-400">
            <div className="space-y-2.5">
              <div className="font-semibold text-white uppercase tracking-widest text-[11px]">Platform</div>
              <Link to="/events" className="block hover:text-cyan-300 transition">Browse Events</Link>
              <Link to="/verify" className="block hover:text-cyan-300 transition">Certificate Verification</Link>
              <Link to="/login" className="block hover:text-cyan-300 transition">Role Portals</Link>
            </div>
            <div className="space-y-2.5">
              <div className="font-semibold text-white uppercase tracking-widest text-[11px]">Team</div>
              <div>Gopi Setty Lakshmi Dheeraj</div>
              <div>Posina Susrusha</div>
              <div>Manepalli Naga Varshitha</div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
