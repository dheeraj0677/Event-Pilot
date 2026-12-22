import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Gavel,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, getBannerClass } from '../../lib/format';
import { Category, EventItem } from '../../types';
import { Badge, Button, Card } from '../../components/ui';
import { DemoBadge } from '../../components/common/Shared';

const FEATURES = [
  {
    icon: <Clock className="h-5 w-5" />,
    title: 'Smart Waitlist Engine',
    desc: 'Atomic capacity holds prevent double-booking. Cancellations auto-offer seats with configurable deadlines and non-splitting team rules.',
  },
  {
    icon: <QrCode className="h-5 w-5" />,
    title: 'Encrypted QR Check-In',
    desc: 'Opaque, PII-free QR passes validated server-side in real time with duplicate-scan locks and manual participant search fallback.',
  },
  {
    icon: <Gavel className="h-5 w-5" />,
    title: 'Rubric Judging & Tie Rules',
    desc: 'Configurable scoring criteria, locked submissions, audit history, tie detection, and organizer-defined tie-breaking priorities.',
  },
  {
    icon: <BarChart3 className="h-5 w-5" />,
    title: 'Live Ops Analytics & CSV',
    desc: 'Chart.js dashboards backed directly by MongoDB aggregations, plus formula-safe CSV exports for participants, attendance, and results.',
  },
];

export function LandingPage() {
  const [events, setEvents] = useState<EventItem[]>([]);

  useEffect(() => {
    api
      .get('/events?limit=3&sort=popular')
      .then((res) => setEvents(res.data?.data || []))
      .catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div className="absolute inset-0 opacity-25 pointer-events-none bg-[radial-gradient(circle_at_top_right,#7A1C33,transparent_45%),radial-gradient(circle_at_bottom_left,#0F766E,transparent_40%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-xs font-medium text-burgundy-200 mb-6">
              <Sparkles className="h-3.5 w-3.5" />
              VIT-AP University &bull; Campus Operations Platform
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-extrabold tracking-tight leading-[1.08]">
              Run every college event like a{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-amber-200">
                modern operations team.
              </span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              EventPilot unifies event publishing, atomic seat capacity, automated waitlist promotion,
              encrypted QR attendance, volunteer shifts, multi-judge scoring, and live analytics — built
              end-to-end for clubs, coordinators, and students.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/events">
                <Button variant="secondary" size="lg">
                  Explore Upcoming Events
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button
                  variant="outline"
                  size="lg"
                  className="bg-white/10 border-white/25 text-white hover:bg-white/20 hover:text-white"
                >
                  Open Role Portal
                </Button>
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-400" />
                Zero-oversell ACID transactions
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-400" />
                5-Role RBAC + CSRF + Audit Logs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-teal-400" />
                Individual &amp; Team workflows
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-navy-900">
            End-to-end lifecycle, zero spreadsheets.
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Every workflow — from draft creation to verified result publication and certificates — runs in
            one cohesive, audited platform.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f) => (
            <Card key={f.title} className="p-5 hover:shadow-elevated transition-shadow">
              <div className="h-10 w-10 rounded-lg bg-navy-50 text-navy-900 flex items-center justify-center mb-4">
                {f.icon}
              </div>
              <h3 className="font-display font-bold text-navy-900 text-sm">{f.title}</h3>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Featured Events */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-display font-bold text-navy-900">Featured Campus Events</h2>
            <p className="text-sm text-slate-500 mt-1">
              Discover flagship competitions, hackathons, and workshops open on EventPilot.
            </p>
          </div>
          <Link to="/events" className="text-sm font-semibold text-burgundy-700 hover:underline inline-flex items-center gap-1">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {events.map((ev) => {
            const cat = typeof ev.categoryId === 'object' ? (ev.categoryId as Category) : null;
            const util = ev.maxCapacity > 0 ? Math.min(100, Math.round((ev.reservedSeats / ev.maxCapacity) * 100)) : 0;
            return (
              <Link key={ev._id} to={`/events/${ev.slug}`} className="group">
                <Card className="overflow-hidden h-full flex flex-col hover:shadow-elevated transition-all">
                  <div className={`h-36 p-5 flex flex-col justify-between text-white relative ${getBannerClass(cat?.colorToken)}`}>
                    {ev.posterEndpoint && (
                      <img src={ev.posterEndpoint} alt={ev.title} className="absolute inset-0 w-full h-full object-cover" />
                    )}
                    <div className="relative flex justify-between items-start gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-white/15 backdrop-blur">
                        {cat?.name || 'Event'}
                      </span>
                      {ev.isDemoData && <DemoBadge compact />}
                    </div>
                    <div className="relative font-display font-bold text-lg leading-tight group-hover:underline">
                      {ev.title}
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge status={ev.status} />
                        <Badge>{ev.participationType === 'team' ? 'Team Event' : 'Individual'}</Badge>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2">{ev.description}</p>
                      <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(ev.eventDate)} &bull; {ev.venue}
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] font-medium text-slate-600 mb-1 tabular-nums">
                        <span>{ev.reservedSeats} / {ev.maxCapacity} {ev.capacityUnit === 'TEAM' ? 'teams' : 'seats'}</span>
                        <span>{util}% filled</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${util >= 100 ? 'bg-amber-500' : 'bg-teal-600'}`}
                          style={{ width: `${util}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Role Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-6">
        <Card className="p-8 bg-gradient-to-br from-navy-50 via-white to-burgundy-50 border-slate-200">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div>
              <h3 className="text-xl font-display font-bold text-navy-900">
                Built for every stakeholder in a campus event
              </h3>
              <p className="text-sm text-slate-600 mt-1 max-w-xl">
                Dedicated role-isolated portals for Administrators, Organizers, Students, Volunteers, and Judges — enforced on both frontend routes and backend APIs.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {['Admin', 'Organizer', 'Student', 'Volunteer', 'Judge'].map((r) => (
                <Link key={r} to="/login">
                  <Button variant="outline" size="sm">
                    {r} Portal
                  </Button>
                </Link>
              ))}
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
