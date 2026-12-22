import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';
import { BrandMark } from '../common/Shared';
import { Button } from '../ui';

export function PublicLayout() {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-[#11100E] text-[#F4EEE2] print-grain">
      <header className="sticky top-0 z-40 bg-[#11100E]/95 backdrop-blur border-b-[1.5px] border-[#2E2A24]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="EventPilot Home">
            <BrandMark light />
          </Link>

          <nav className="hidden md:flex items-center gap-6 font-mono text-xs font-semibold uppercase tracking-widest text-[#B5AB9A]">
            <Link
              to="/events"
              className={`py-1 border-b-2 transition ${
                location.pathname.startsWith('/events')
                  ? 'border-[#D9381E] text-[#F4EEE2]'
                  : 'border-transparent hover:text-[#E6A91A]'
              }`}
            >
              Events
            </Link>
            <Link
              to="/verify"
              className={`py-1 border-b-2 transition ${
                location.pathname.startsWith('/verify')
                  ? 'border-[#D9381E] text-[#F4EEE2]'
                  : 'border-transparent hover:text-[#E6A91A]'
              }`}
            >
              Verify Pass
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link to={getDashboardPathForRole(user.role)}>
                <Button size="sm" variant="secondary">Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">Sign In</Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Register</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t-2 border-[#2E2A24] bg-[#0B0A08] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between gap-10">
          <div>
            <BrandMark light />
            <p className="text-xs text-[#8A8072] mt-4 max-w-xs leading-relaxed">
              Built for packed campus auditoriums, tight check-in desks, fair waitlists, and transparent judging.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-12 font-mono text-xs text-[#B5AB9A]">
            <div className="space-y-2.5">
              <div className="text-[#E6A91A] uppercase tracking-widest font-bold text-[10px]">Navigate</div>
              <Link to="/events" className="block hover:text-white transition">All Events</Link>
              <Link to="/verify" className="block hover:text-white transition">Verify Certificate</Link>
              <Link to="/login" className="block hover:text-white transition">Staff &amp; Student Login</Link>
            </div>
            <div className="space-y-2.5">
              <div className="text-[#E6A91A] uppercase tracking-widest font-bold text-[10px]">Team</div>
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
