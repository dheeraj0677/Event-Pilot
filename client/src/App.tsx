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
import { LoginPage, RegisterPage } from './pages/public/AuthPages';
import { VerifyCertificatePage } from './pages/public/VerifyCertificatePage';

import { StudentDashboard } from './pages/student/StudentDashboard';
import { MyQRPassesPage, MyRegistrationsPage, TeamsPage } from './pages/student/StudentPages';
import { CertificatePage } from './pages/student/CertificatePage';

import {
  EventFormPage,
  ManageEventsPage,
  OrganizerAnalyticsPage,
  OrganizerDashboard,
} from './pages/organizer/OrganizerPages';
import { EventWorkspacePage } from './pages/organizer/EventWorkspacePage';

import {
  CheckInActivityPage,
  CheckInScannerPage,
  VolunteerDashboard,
  VolunteerDutiesPage,
} from './pages/volunteer/VolunteerPages';

import {
  EvaluationFormPage,
  JudgeDashboard,
  JudgeEventsPage,
  ScoringHistoryPage,
} from './pages/judge/JudgePages';

import {
  AdminAnalyticsPage,
  AdminAuditLogsPage,
  AdminCategoriesPage,
  AdminDashboard,
  AdminEventsPage,
  AdminUsersPage,
} from './pages/admin/AdminPages';

import { NotificationsPage, ProfilePage } from './pages/shared/SharedPages';

function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="text-6xl font-display font-extrabold text-navy-900">404</div>
      <h1 className="mt-2 text-xl font-display font-bold text-slate-800">Page not found</h1>
      <p className="mt-1 text-sm text-slate-500">The requested route does not exist on EventPilot.</p>
      <Link to="/" className="mt-6">
        <Button>Return Home</Button>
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
          {/* Public routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route path="/events/:id/leaderboard" element={<LeaderboardPublicPage />} />
            <Route path="/verify" element={<VerifyCertificatePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* Shared authenticated routes */}
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* Student Portal */}
          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<StudentDashboard />} />
            <Route path="registrations" element={<MyRegistrationsPage />} />
            <Route path="qr-passes" element={<MyQRPassesPage />} />
            <Route path="teams" element={<TeamsPage />} />
            <Route path="certificates/:registrationId" element={<CertificatePage />} />
          </Route>

          {/* Organizer Portal (also accessible by Admin for event workspace management) */}
          <Route
            path="/organizer"
            element={
              <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<OrganizerDashboard />} />
            <Route path="events" element={<ManageEventsPage />} />
            <Route path="events/new" element={<EventFormPage />} />
            <Route path="events/:id" element={<EventWorkspacePage />} />
            <Route path="events/:id/edit" element={<EventFormPage />} />
            <Route path="analytics" element={<OrganizerAnalyticsPage />} />
          </Route>

          {/* Volunteer Portal */}
          <Route
            path="/volunteer"
            element={
              <ProtectedRoute allowedRoles={['volunteer']}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<VolunteerDashboard />} />
            <Route path="duties" element={<VolunteerDutiesPage />} />
            <Route path="scanner" element={<CheckInScannerPage />} />
            <Route path="activity" element={<CheckInActivityPage />} />
          </Route>

          {/* Judge Portal */}
          <Route
            path="/judge"
            element={
              <ProtectedRoute allowedRoles={['judge']}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<JudgeDashboard />} />
            <Route path="events" element={<JudgeEventsPage />} />
            <Route path="events/:eventId" element={<EvaluationFormPage />} />
            <Route path="history" element={<ScoringHistoryPage />} />
          </Route>

          {/* Admin Portal */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="events" element={<AdminEventsPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="analytics" element={<AdminAnalyticsPage />} />
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
          </Route>

          {/* Catch-all */}
          <Route element={<PublicLayout />}>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
