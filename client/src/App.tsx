import React from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/common/Shared';
import { PublicLayout } from './components/layout/PublicLayout';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { Button } from './components/ui';

import { LandingPage } from './pages/public/LandingPage';
import { EventsPage } from './pages/public/EventsPage';
import { EventDetailPage } from './pages/public/EventDetailPage';
import { LeaderboardPublicPage } from './pages/public/LeaderboardPublicPage';
import { ClubLoginPage, LoginPage, RegisterPage } from './pages/public/AuthPages';
import { ClubDetailPage, ClubsDirectoryPage } from './pages/public/ClubsPages';
import { VerifyCertificatePage } from './pages/public/VerifyCertificatePage';

import { StudentDashboard } from './pages/student/StudentDashboard';
import { MyQRPassesPage, MyRegistrationsPage, TeamsPage } from './pages/student/StudentPages';
import { SavedEventsPage } from './pages/student/SavedEventsPage';
import { CertificatePage } from './pages/student/CertificatePage';

import { ClubDashboard, ClubEventsListPage, ClubProfilePage } from './pages/club/ClubAdminPages';
import { ClubEventWorkspacePage } from './pages/club/ClubEventWorkspacePage';
import { EventFormPage } from './pages/organizer/OrganizerPages';

import {
  AdminAnalyticsPage,
  AdminAuditLogsPage,
  AdminCategoriesPage,
  AdminDashboard,
  AdminEventsPage,
  AdminUsersPage,
} from './pages/admin/AdminPages';
import { AdminClubsPage } from './pages/admin/AdminClubsPage';

import { NotificationsPage, ProfilePage } from './pages/shared/SharedPages';

function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="text-6xl font-display font-semibold text-[#163A2F]">404</div>
      <h1 className="mt-2 text-xl font-display font-semibold text-[#1F2421]">Page not found</h1>
      <p className="mt-1 text-sm text-[#686B64]">The requested page does not exist on EventPilot.</p>
      <Link to="/" className="mt-6">
        <Button>Back to Campus Bulletin</Button>
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <Routes>
          {/* Public Campus Discovery Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route path="/events/:id/leaderboard" element={<LeaderboardPublicPage />} />
            <Route path="/clubs" element={<ClubsDirectoryPage />} />
            <Route path="/clubs/:slug" element={<ClubDetailPage />} />
            <Route path="/verify" element={<VerifyCertificatePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/login/club" element={<ClubLoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* Shared Authenticated */}
          <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* Student Portal */}
          <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<StudentDashboard />} />
            <Route path="saved" element={<SavedEventsPage />} />
            <Route path="registrations" element={<MyRegistrationsPage />} />
            <Route path="qr-passes" element={<MyQRPassesPage />} />
            <Route path="teams" element={<TeamsPage />} />
            <Route path="certificates/:registrationId" element={<CertificatePage />} />
          </Route>

          {/* Club Admin Portal (strictly isolated to own club) */}
          <Route path="/club" element={<ProtectedRoute allowedRoles={['club_admin', 'organizer', 'admin']}><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<ClubDashboard />} />
            <Route path="events" element={<ClubEventsListPage />} />
            <Route path="events/new" element={<EventFormPage />} />
            <Route path="events/:id" element={<ClubEventWorkspacePage />} />
            <Route path="events/:id/edit" element={<EventFormPage />} />
            <Route path="profile" element={<ClubProfilePage />} />
            <Route path="analytics" element={<ClubDashboard />} />
          </Route>

          {/* Campus Admin Portal (club approval & governance) */}
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="clubs" element={<AdminClubsPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="events" element={<AdminEventsPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="analytics" element={<AdminAnalyticsPage />} />
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
          </Route>

          <Route element={<PublicLayout />}>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
