import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Gavel,
  Lock,
  QrCode,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, getBannerClass } from '../../lib/format';
import { Category, EventItem } from '../../types';
import { Badge, Button, Card } from '../../components/ui';
import { DemoBadge } from '../../components/common/Shared';

const METRICS = [
  { label: 'Capacity Guarantee', value: '0%', sub: 'Overbooking under concurrency' },
  { label: 'QR Pass Security', value: '256-bit', sub: 'Opaque tokens, zero PII inside' },
  { label: 'Access Control', value: '5 Roles', sub: 'Admin, Org, Student, Vol, Judge' },
  { label: 'Governance Trail', value: '100%', sub: 'Overrides & edits audited' },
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
    <div className="relative overflow-hidden">
      {/* Monumental Dark Institutional Hero */}
      <section className="relative pt-16 pb-20 lg:pt-24 lg:pb-28 border-b border-white/[0.07]">
        {/* Subtle fading grid & ambient orbs */}
        <div
          className="absolute inset-0 cyber-grid opacity-70 pointer-events-none"
          style={{ maskImage: 'radial-gradient(ellipse 75% 65% at 50% 35%, black 20%, transparent 100%)' }}
        />
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-cyan-500/15 blur-[120px] pointer-events-none" />
        <div className="absolute top-32 right-0 w-[380px] h-[380px] rounded-full bg-indigo-500/15 blur-[120px] pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2.5 rounded-full bg-white/[0.05] border border-cyan-400/25 px-4 py-1.5 text-xs font-medium text-cyan-200 backdrop-blur">
                <span className="h-2 w-2 rounded-full bg-cyan-400 pulse-dot" />
                VIT-AP University &bull; Event Operations Infrastructure
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-extrabold tracking-[-0.03em] leading-[1.06] text-white">
                The operating system for{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-300">
                  modern campus events.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-2xl">
                EventPilot replaces fragmented forms and spreadsheets with institutional-grade event
                infrastructure — atomic seat control, automated waitlist promotion, encrypted QR
                check-ins, multi-judge scoring, and real-time analytics.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to="/events">
                  <Button size="lg">
                    Explore Events
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" size="lg">
                    Open Role Portal
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ACID replica-set transactions
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
                  CSRF + HttpOnly JWT sessions
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-indigo-400" />
                  Audited score &amp; override locks
                </span>
              </div>
            </div>

            {/* Right Minimal Orbital Infrastructure Graphic */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-md aspect-square glass-surface rounded-3xl p-6 flex items-center justify-center overflow-hidden border border-cyan-400/20">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.16),transparent_65%)]" />
                <svg viewBox="0 0 360 360" className="relative w-full h-full" aria-hidden="true">
                  <defs>
                    <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="#6366F1" stopOpacity="0.2" />
                    </linearGradient>
                    <radialGradient id="coreGrad" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.38" />
                      <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  {/* Concentric orbital rings */}
                  <circle cx="180" cy="180" r="142" fill="none" stroke="rgba(148,163,184,0.14)" strokeWidth="1" strokeDasharray="4 6" />
                  <circle cx="180" cy="180" r="106" fill="none" stroke="url(#ringGrad)" strokeWidth="1.5" />
                  <circle cx="180" cy="180" r="68" fill="none" stroke="rgba(34,211,238,0.35)" strokeWidth="1" />
                  <circle cx="180" cy="180" r="62" fill="url(#coreGrad)" />

                  {/* Connection lines */}
                  <line x1="180" y1="180" x2="180" y2="38" stroke="rgba(34,211,238,0.28)" strokeWidth="1" />
                  <line x1="180" y1="180" x2="303" y2="251" stroke="rgba(99,102,241,0.32)" strokeWidth="1" />
                  <line x1="180" y1="180" x2="57" y2="251" stroke="rgba(52,211,153,0.28)" strokeWidth="1" />

                  {/* Center emblem */}
                  <circle cx="180" cy="180" r="34" fill="#090F1D" stroke="#22D3EE" strokeWidth="1.5" />
                  <text x="180" y="176" textAnchor="middle" fill="#E2E8F0" fontSize="11" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                    EVENT
                  </text>
                  <text x="180" y="191" textAnchor="middle" fill="#22D3EE" fontSize="11" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                    PILOT
                  </text>

                  {/* Orbit nodes */}
                  <g transform="translate(180,38)">
                    <circle r="18" fill="#0B162C" stroke="#22D3EE" strokeWidth="1.2" />
                    <text y="4" textAnchor="middle" fill="#67E8F9" fontSize="9" fontWeight="700">QR</text>
                  </g>
                  <g transform="translate(303,251)">
                    <circle r="20" fill="#0B162C" stroke="#818CF8" strokeWidth="1.2" />
                    <text y="4" textAnchor="middle" fill="#C7D2FE" fontSize="8" fontWeight="700">SCORE</text>
                  </g>
                  <g transform="translate(57,251)">
                    <circle r="20" fill="#0B162C" stroke="#34D399" strokeWidth="1.2" />
                    <text y="4" textAnchor="middle" fill="#6EE7B7" fontSize="8" fontWeight="700">QUEUE</text>
                  </g>
                </svg>

                {/* Floating telemetry pills */}
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-[11px] font-mono bg-obsidian-950/85 border border-white/10 rounded-xl px-3.5 py-2 backdrop-blur">
                  <span className="text-slate-400">STATUS</span>
                  <span className="text-emerald-400 font-semibold inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    ALL SYSTEMS NOMINAL
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Hairline Metrics Strip */}
          <div className="mt-16 grid grid-cols-2 lg:grid-cols-4 rounded-2xl glass-surface overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
            {METRICS.map((m) => (
              <div key={m.label} className="p-5 sm:p-6">
                <div className="text-[11px] uppercase tracking-widest text-slate-400 font-semibold">{m.label}</div>
                <div className="mt-1.5 text-2xl sm:text-3xl font-display font-bold text-white tabular-nums">{m.value}</div>
                <div className="mt-1 text-xs text-slate-500">{m.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bento Capabilities Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-2xl mb-12">
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-400 mb-2">
            Architecture
          </div>
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-white tracking-tight">
            Built for precision at every stage of the event lifecycle.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Wide Card 1: Waitlist */}
          <Card className="md:col-span-7 p-7 glass-surface-hover flex flex-col justify-between gap-6">
            <div>
              <div className="h-10 w-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center justify-center mb-4">
                <Clock className="h-5 w-5" />
              </div>
              <h3 className="text-xl font-display font-bold text-white">Smart Waitlist Engine</h3>
              <p className="mt-2 text-sm text-slate-400 max-w-lg leading-relaxed">
                Atomic capacity holds prevent double-allocation. Cancellations automatically trigger expiring seat offers with non-splitting team capacity rules and full audit history.
              </p>
            </div>
            <div className="rounded-xl bg-obsidian-950/70 border border-white/[0.08] p-4 space-y-2.5 text-xs font-mono">
              <div className="flex justify-between text-slate-300">
                <span>Seat Allocation Ledger</span>
                <span className="text-cyan-300 tabular-nums">49 confirmed &bull; 1 offer held</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden flex">
                <div className="h-full bg-gradient-to-r from-cyan-400 to-sky-500" style={{ width: '94%' }} />
                <div className="h-full bg-amber-400" style={{ width: '6%' }} />
              </div>
            </div>
          </Card>

          {/* Compact Card 2: QR */}
          <Card className="md:col-span-5 p-7 glass-surface-hover flex flex-col justify-between gap-5">
            <div>
              <div className="h-10 w-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center mb-4">
                <QrCode className="h-5 w-5" />
              </div>
              <h3 className="text-xl font-display font-bold text-white">Zero-PII QR Check-In</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Opaque 256-bit tokens verified server-side with unique database locks against duplicate scans and instant camera + manual fallback.
              </p>
            </div>
            <div className="rounded-xl bg-obsidian-950/70 border border-emerald-400/20 px-3.5 py-2.5 text-[11px] font-mono text-emerald-300 flex items-center justify-between">
              <span className="truncate">ep1.a9f3...c82e</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">VERIFIED</span>
            </div>
          </Card>

          {/* Compact Card 3: Judging */}
          <Card className="md:col-span-5 p-7 glass-surface-hover flex flex-col justify-between gap-5">
            <div>
              <div className="h-10 w-10 rounded-xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 flex items-center justify-center mb-4">
                <Gavel className="h-5 w-5" />
              </div>
              <h3 className="text-xl font-display font-bold text-white">Rubric Judging &amp; Tie Rules</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Dynamic scoring criteria, locked submissions, versioned reopen history, and deterministic tie-breaking rules defined by organizers.
              </p>
            </div>
            <div className="space-y-2 text-[11px] text-slate-300">
              {[
                { k: 'Technical Execution', p: 92 },
                { k: 'Creativity', p: 84 },
                { k: 'Presentation', p: 88 },
              ].map((row) => (
                <div key={row.k} className="space-y-1">
                  <div className="flex justify-between"><span>{row.k}</span><span className="tabular-nums text-cyan-300">{row.p}%</span></div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-cyan-400" style={{ width: `${row.p}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Wide Card 4: Analytics */}
          <Card className="md:col-span-7 p-7 glass-surface-hover flex flex-col justify-between gap-6">
            <div>
              <div className="h-10 w-10 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300 flex items-center justify-center mb-4">
                <BarChart3 className="h-5 w-5" />
              </div>
              <h3 className="text-xl font-display font-bold text-white">Real-Time Analytics &amp; Safe Exports</h3>
              <p className="mt-2 text-sm text-slate-400 max-w-lg leading-relaxed">
                Monitor attendance rates, capacity utilization, registration trends, and evaluation spreads directly from MongoDB aggregations — exportable as formula-safe CSV reports.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-xs">
              {[
                { label: 'Participants CSV', status: 'RFC-4180' },
                { label: 'Attendance CSV', status: 'Audited' },
                { label: 'Results CSV', status: 'Verified' },
              ].map((chip) => (
                <div key={chip.label} className="rounded-xl bg-obsidian-950/70 border border-white/[0.08] p-3">
                  <div className="font-semibold text-white">{chip.label}</div>
                  <div className="text-[11px] text-cyan-400 mt-0.5">{chip.status}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* Featured Campus Events */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-400 mb-1.5">
              Live Schedule
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">Featured Events</h2>
          </div>
          <Link to="/events" className="text-sm font-semibold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {events.map((ev) => {
            const cat = typeof ev.categoryId === 'object' ? (ev.categoryId as Category) : null;
            const util = ev.maxCapacity > 0 ? Math.min(100, Math.round((ev.reservedSeats / ev.maxCapacity) * 100)) : 0;
            return (
              <Link key={ev._id} to={`/events/${ev.slug}`} className="group">
                <Card className="overflow-hidden h-full flex flex-col glass-surface-hover">
                  <div className={`h-36 p-5 flex flex-col justify-between text-white relative ${getBannerClass(cat?.colorToken)}`}>
                    {ev.posterEndpoint && (
                      <img src={ev.posterEndpoint} alt={ev.title} className="absolute inset-0 w-full h-full object-cover opacity-80" />
                    )}
                    <div className="relative flex justify-between items-start gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-widest px-2.5 py-1 rounded-full bg-black/40 border border-white/15 backdrop-blur">
                        {cat?.name || 'Event'}
                      </span>
                      {ev.isDemoData && <DemoBadge compact />}
                    </div>
                    <div className="relative font-display font-bold text-lg leading-tight group-hover:text-cyan-200 transition">
                      {ev.title}
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge status={ev.status} />
                        <Badge>{ev.participationType === 'team' ? 'Team Event' : 'Individual'}</Badge>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2">{ev.description}</p>
                      <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
                        <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                        {formatDate(ev.eventDate)} &bull; {ev.venue}
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] font-medium text-slate-400 mb-1.5 tabular-nums">
                        <span>{ev.reservedSeats} / {ev.maxCapacity} {ev.capacityUnit === 'TEAM' ? 'teams' : 'seats'}</span>
                        <span className="text-cyan-300">{util}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${util >= 100 ? 'bg-amber-400' : 'bg-gradient-to-r from-cyan-400 to-emerald-400'}`}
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

      {/* Role Portal Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-6">
        <div className="relative overflow-hidden rounded-3xl glass-surface border border-cyan-400/20 p-8 sm:p-10">
          <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-cyan-500/15 blur-[90px] pointer-events-none" />
          <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div>
              <h3 className="text-2xl font-display font-bold text-white">
                Dedicated workspaces for every role.
              </h3>
              <p className="text-sm text-slate-400 mt-2 max-w-xl">
                Strict role-isolated portals for Administrators, Organizers, Students, Volunteers, and Judges — enforced on every API route and database query.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {['Admin', 'Organizer', 'Student', 'Volunteer', 'Judge'].map((r) => (
                <Link key={r} to="/login">
                  <Button variant="outline" size="sm">
                    <Users className="h-3.5 w-3.5 text-cyan-400" />
                    {r}
                  </Button>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
