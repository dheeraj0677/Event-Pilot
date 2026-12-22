import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';
import { BrandMark } from '../common/Shared';
import { Button } from '../ui';

export function PublicLayout() {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#1F2421]">
      <header className="sticky top-0 z-40 bg-[#F7F5F0]/92 backdrop-blur-md border-b border-[#DFDDD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="EventPilot Home">
            <BrandMark />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525651]">
            <Link
              to="/events"
              className={`py-1 transition border-b-2 ${
                location.pathname.startsWith('/events')
                  ? 'border-[#163A2F] text-[#163A2F] font-semibold'
                  : 'border-transparent hover:text-[#163A2F]'
              }`}
            >
              Campus Events
            </Link>
            <Link
              to="/clubs"
              className={`py-1 transition border-b-2 ${
                location.pathname.startsWith('/clubs')
                  ? 'border-[#163A2F] text-[#163A2F] font-semibold'
                  : 'border-transparent hover:text-[#163A2F]'
              }`}
            >
              Clubs
            </Link>
            <Link
              to="/verify"
              className={`py-1 transition border-b-2 ${
                location.pathname.startsWith('/verify')
                  ? 'border-[#163A2F] text-[#163A2F] font-semibold'
                  : 'border-transparent hover:text-[#163A2F]'
              }`}
            >
              Verify Certificate
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <Link to={getDashboardPathForRole(user.role)}>
                <Button size="sm">Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login/club">
                  <Button variant="ghost" size="sm">Club Login</Button>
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

      <footer className="border-t border-[#DFDDD3] bg-[#FFFFFF] py-12 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between gap-8">
          <div>
            <BrandMark />
            <p className="text-xs text-[#686B64] mt-3 max-w-xs leading-relaxed">
              The shared campus event bulletin for VIT-AP University — every club event, poster, registration form, and announcement in one place.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-10 text-xs text-[#525651]">
            <div className="space-y-2">
              <div className="font-semibold text-[#163A2F] uppercase tracking-wider text-[11px]">Explore</div>
              <Link to="/events" className="block hover:text-[#163A2F]">All Events</Link>
              <Link to="/clubs" className="block hover:text-[#163A2F]">Clubs Directory</Link>
              <Link to="/verify" className="block hover:text-[#163A2F]">Verify Certificate</Link>
            </div>
            <div className="space-y-2">
              <div className="font-semibold text-[#163A2F] uppercase tracking-wider text-[11px]">Portals</div>
              <Link to="/login" className="block hover:text-[#163A2F]">Student Login</Link>
              <Link to="/login/club" className="block hover:text-[#163A2F]">Club Admin Login</Link>
              <Link to="/register" className="block hover:text-[#163A2F]">Student Sign Up</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
