import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Badge, EmptyState, ErrorState, StatCard } from '../components/ui';
import { DemoBadge } from '../components/common/Shared';
import { LoginPage } from '../pages/public/AuthPages';
import { LeaderboardPublicPage } from '../pages/public/LeaderboardPublicPage';
import { AuthProvider } from '../context/AuthContext';
import { api } from '../lib/api';

vi.mock('../lib/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
  ensureCsrfToken: vi.fn().mockResolvedValue('csrf-test'),
  getApiErrorMessage: () => 'Request failed',
}));

describe('EventPilot UI components & pages', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.get).mockResolvedValue({ data: { data: null } });
  });

  it('renders status badges and demo data label', () => {
    render(
      <div>
        <Badge status="registration_open" />
        <Badge status="waitlisted" />
        <DemoBadge />
      </div>
    );
    expect(screen.getByText('Registration Open')).toBeInTheDocument();
    expect(screen.getByText('Waitlisted')).toBeInTheDocument();
    expect(screen.getByText('Sample Data')).toBeInTheDocument();
  });

  it('renders StatCard, EmptyState, and ErrorState', () => {
    render(
      <div>
        <StatCard label="Confirmed" value={49} hint="of 50 seats" />
        <EmptyState title="No events" description="Try another filter" />
        <ErrorState message="Network timeout" />
      </div>
    );
    expect(screen.getByText('49')).toBeInTheDocument();
    expect(screen.getByText('No events')).toBeInTheDocument();
    expect(screen.getByText('Network timeout')).toBeInTheDocument();
  });

  it('renders login form and fills demo credentials on quick-fill click', async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    );
    await waitFor(() => expect(screen.getByText('Sign in to EventPilot')).toBeInTheDocument());
    await user.click(screen.getByText('Student #1 (Registered)'));
    expect(screen.getByPlaceholderText('you@vitapstudent.ac.in')).toHaveValue('student1@eventpilot.demo');
  });

  it('displays unresolved tie notice and joint rank badge on leaderboard', async () => {
    vi.mocked(api.get)
      .mockResolvedValueOnce({ data: { data: { _id: 'ev1', slug: 'codeverse-2027' } } })
      .mockResolvedValueOnce({
        data: {
          data: {
            event: { _id: 'ev1', title: 'CodeVerse 2027', slug: 'codeverse-2027', resultsPublished: true, tieBreakerCriterionIds: [], isDemoData: true },
            criteria: [{ _id: 'c1', name: 'Creativity', maxMarks: 50 }],
            maxPossibleScore: 50,
            hasUnresolvedTies: true,
            unresolvedTieCount: 2,
            entries: [
              { rank: 1, isTied: true, resolvedByTieBreaker: false, tieBreakerNote: '', registrationId: 'r1', registrationCode: 'CV-1', participationType: 'individual', displayName: 'Alice', judgesCount: 1, averageTotal: 45, maxPossibleScore: 50, criterionAverages: [{ criterionId: 'c1', name: 'Creativity', maxMarks: 50, avgScore: 45 }] },
              { rank: 1, isTied: true, resolvedByTieBreaker: false, tieBreakerNote: '', registrationId: 'r2', registrationCode: 'CV-2', participationType: 'individual', displayName: 'Bob', judgesCount: 1, averageTotal: 45, maxPossibleScore: 50, criterionAverages: [{ criterionId: 'c1', name: 'Creativity', maxMarks: 50, avgScore: 45 }] },
            ],
          },
        },
      });

    render(
      <MemoryRouter initialEntries={['/events/codeverse-2027/leaderboard']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/events/:id/leaderboard" element={<LeaderboardPublicPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText(/Unresolved Tie\(s\) Detected/i)).toBeInTheDocument());
    expect(screen.getAllByText('Tied').length).toBe(2);
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
  });
});
