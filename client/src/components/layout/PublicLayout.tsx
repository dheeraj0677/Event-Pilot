import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';
import { BrandMark } from '../common/Shared';
import { Button } from '../ui';

export function PublicLayout() {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="EventPilot Home">
            <BrandMark />
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link
              to="/events"
              className={location.pathname.startsWith('/events') ? 'text-navy-900 font-semibold' : 'hover:text-navy-900'}
            >
              Discover Events
            </Link>
            <Link
              to="/verify"
              className={location.pathname.startsWith('/verify') ? 'text-navy-900 font-semibold' : 'hover:text-navy-900'}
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

      <footer className="border-t border-slate-200 bg-white py-10 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between gap-6">
          <div>
            <BrandMark />
            <p className="text-xs text-slate-500 mt-3 max-w-xs">
              Smart College Event Management &amp; Operations Platform built for VIT-AP University (CSE3001 – Agile Development Process).
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 text-xs text-slate-600">
            <div className="space-y-2">
              <div className="font-semibold text-navy-900 uppercase tracking-wider">Platform</div>
              <Link to="/events" className="block hover:text-navy-900">Browse Events</Link>
              <Link to="/verify" className="block hover:text-navy-900">Certificate Verification</Link>
              <Link to="/login" className="block hover:text-navy-900">Role Portals</Link>
            </div>
            <div className="space-y-2">
              <div className="font-semibold text-navy-900 uppercase tracking-wider">Project Team</div>
              <div>Gopi Setty Lakshmi Dheeraj (24BCE7156)</div>
              <div>Posina Susrusha (24BCE7249)</div>
              <div>Manepalli Naga Varshitha (24BCE7849)</div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
