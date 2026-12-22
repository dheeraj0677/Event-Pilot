import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Gavel,
  MapPin,
  QrCode,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, getBannerClass } from '../../lib/format';
import { Category, EventItem } from '../../types';
import { Badge, Button } from '../../components/ui';
import { DemoBadge } from '../../components/common/Shared';

const TICKER_ITEMS = [
  'CODEVERSE 2027',
  'HACKSPRINT 2027',
  'SMART WAITLIST QUEUES',
  'QR GATE CHECK-IN',
  'LIVE LEADERBOARDS',
  'TEAM INVITE CODES',
  'RUBRIC SCORING',
  'VIT-AP CAMPUS DESK',
];

const TICKET_DECK = [
  {
    id: 'cv',
    code: 'CV27-0049',
    tag: 'CODING CONTEST',
    title: 'CODEVERSE 2027',
    date: '09 JAN',
    venue: 'CB AUDITORIUM',
    seats: '49 / 50 SEATS',
    bg: 'bg-[#D9381E]',
    ink: 'text-[#FAF6EE]',
    accent: 'bg-[#E6A91A] text-[#11100E]',
    rotate: '-rotate-3',
  },
  {
    id: 'hs',
    code: 'HS27-TEAM',
    tag: '24H HACKATHON',
    title: 'HACKSPRINT 2027',
    date: '23 JAN',
    venue: 'AB1 INNOVATION LAB',
    seats: '15 TEAMS MAX',
    bg: 'bg-[#1F6E4A]',
    ink: 'text-[#FAF6EE]',
    accent: 'bg-[#F4EEE2] text-[#11100E]',
    rotate: 'rotate-2',
  },
  {
    id: 'ai',
    code: 'AI26-LIVE',
    tag: 'SUMMIT & DEMO',
    title: 'AI INNOVATION SUMMIT',
    date: 'RESULTS OUT',
    venue: 'MINI AUDITORIUM',
    seats: 'CERTIFICATES LIVE',
    bg: 'bg-[#E6A91A]',
    ink: 'text-[#11100E]',
    accent: 'bg-[#11100E] text-[#F4EEE2]',
    rotate: 'rotate-6',
  },
];

const FALLBACK_LINEUP = [
  {
    _id: 'sample-cv',
    slug: 'codeverse-2027',
    title: 'CodeVerse 2027',
    description: 'Flagship competitive engineering showcase with automated waitlist offers, QR gate check-ins, and tie-breaker judging.',
    category: 'Coding Contest',
    banner: 'banner-burgundy',
    status: 'full',
    type: 'SOLO',
    date: 'Jan 2027',
    venue: 'Central Block Auditorium',
    reserved: 50,
    cap: 50,
    unit: 'SEATS',
  },
  {
    _id: 'sample-hs',
    slug: 'hacksprint-2027',
    title: 'HackSprint 2027',
    description: '24-hour team sprint for smart campus tooling. Join via invite code HACK2027 — teams never split on waitlist promotion.',
    category: 'Hackathon',
    banner: 'banner-teal',
    status: 'registration_open',
    type: 'TEAM',
    date: 'Jan 2027',
    venue: 'AB1 Innovation Labs',
    reserved: 3,
    cap: 15,
    unit: 'TEAMS',
  },
  {
    _id: 'sample-cw',
    slug: 'cloud-native-workshop',
    title: 'Cloud Native Workshop',
    description: 'Hands-on containers, CI/CD pipelines, and observability lab opening soon for semester participants.',
    category: 'Workshop',
    banner: 'banner-amber',
    status: 'published',
    type: 'SOLO',
    date: 'Feb 2027',
    venue: 'CB-305 Systems Lab',
    reserved: 0,
    cap: 60,
    unit: 'SEATS',
  },
];

const ROLE_TABS = [
  {
    key: 'Organizer',
    icon: <Calendar className="h-4 w-4" />,
    headline: 'Keep every seat, shift, and score straight.',
    points: ['Publish drafts with lifecycle checks', 'Watch waitlist queues move automatically', 'Download formula-safe CSV sheets in one click'],
    accent: 'bg-[#D9381E]',
    badge: 'EVENT CONTROL',
    statA: { label: 'CAPACITY', value: '49/50' },
    statB: { label: 'WAITLIST', value: '06' },
    statC: { label: 'CHECK-INS', value: '14' },
  },
  {
    key: 'Student',
    icon: <Ticket className="h-4 w-4" />,
    headline: 'One pass. Zero confusion at the door.',
    points: ['Register solo or build a team via invite code', 'Accept expiring waitlist seat offers in seconds', 'Grab your QR pass and print certificates later'],
    accent: 'bg-[#1F6E4A]',
    badge: 'ATTENDEE PASS',
    statA: { label: 'PASS CODE', value: 'CV27' },
    statB: { label: 'TEAM', value: 'HACK27' },
    statC: { label: 'STATUS', value: 'VALID' },
  },
  {
    key: 'Volunteer',
    icon: <QrCode className="h-4 w-4" />,
    headline: 'Clear queues at the gate from any phone.',
    points: ['Camera scanner flags valid, used, or wrong-event passes', 'Instant name/roll search fallback when phones die', 'Duplicate scans blocked even at the same millisecond'],
    accent: 'bg-[#E6A91A]',
    badge: 'GATE SCANNER',
    statA: { label: 'DESK', value: 'GATE A' },
    statB: { label: 'SHIFT', value: '08:00' },
    statC: { label: 'MODE', value: 'QR LIVE' },
  },
  {
    key: 'Judge',
    icon: <Gavel className="h-4 w-4" />,
    headline: 'Score against the rubric. Lock it clean.',
    points: ['Enter criterion marks with live server-side totals', 'Submitted sheets lock against accidental edits', 'Tie-breaker rules decide close finishes transparently'],
    accent: 'bg-[#262344]',
    badge: 'SCORING SHEET',
    statA: { label: 'MAX MARKS', value: '100' },
    statB: { label: 'CRITERIA', value: '04' },
    statC: { label: 'TIES', value: 'FLAGGED' },
  },
  {
    key: 'Admin',
    icon: <ShieldCheck className="h-4 w-4" />,
    headline: 'Total oversight across every club on campus.',
    points: ['Provision organizer, judge, and volunteer accounts', 'Suspend accounts with immediate session revocation', 'Inspect immutable audit logs for every override'],
    accent: 'bg-[#11100E]',
    badge: 'GOVERNANCE',
    statA: { label: 'ROLES', value: '05' },
    statB: { label: 'TABLES', value: '18' },
    statC: { label: 'AUDITED', value: '100%' },
  },
];

const BLOCKS = [
  { num: '01', title: 'NO OVERSELLING', text: 'Atomic database capacity holds lock every seat — even when fifty clicks arrive at once.', bg: 'bg-[#D9381E] text-[#FAF6EE]', tag: 'SEAT LOCK' },
  { num: '02', title: 'SELF-SERVE WAITLISTS', text: 'Cancellations auto-offer the next ticket with a ticking deadline. No manual chasing.', bg: 'bg-[#E6A91A] text-[#11100E]', tag: 'AUTO OFFER' },
  { num: '03', title: 'ZERO-PII QR PASSES', text: 'Random opaque tokens keep student data private while blocking screenshot reuse.', bg: 'bg-[#1F6E4A] text-[#FAF6EE]', tag: 'GATE READY' },
  { num: '04', title: 'HONEST LEADERBOARDS', text: 'Exact ties stay tied until your configured tie-breaker separates them cleanly.', bg: 'bg-[#1A1815] text-[#F4EEE2]', tag: 'FAIR PLAY' },
];

export function LandingPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [activeTicket, setActiveTicket] = useState(0);
  const [activeRoleIdx, setActiveRoleIdx] = useState(0);

  useEffect(() => {
    api
      .get('/events?limit=3&sort=popular')
      .then((res) => setEvents(res.data?.data || []))
      .catch(() => {});
  }, []);

  const activeRole = ROLE_TABS[activeRoleIdx];

  return (
    <div className="bg-[#11100E] text-[#F4EEE2] overflow-x-clip">
      {/* High-Energy Poster Hero with Interactive Ticket Deck */}
      <section className="relative border-b-2 border-[#2E2A24]">
        {/* Diagonal editorial accent stripe */}
        <div
          className="absolute inset-0 pointer-events-none opacity-40"
          style={{
            backgroundImage:
              'repeating-linear-gradient(-45deg, rgba(230,169,26,0.035) 0px, rgba(230,169,26,0.035) 1px, transparent 1px, transparent 18px)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-10 border-b border-[#2E2A24] font-mono text-[11px] uppercase tracking-[0.18em] text-[#B5AB9A]">
            <span className="inline-flex items-center gap-2 text-[#E6A91A] font-bold">
              <span className="inline-block h-2.5 w-2.5 bg-[#D9381E]" />
              VIT-AP Campus Event Desk
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="px-2 py-0.5 bg-[#1F6E4A] text-[#FAF6EE] font-bold text-[10px]">SEASON 2027</span>
              CLICK TICKETS TO FLIP
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Bold Poster Masthead */}
            <div className="lg:col-span-7 space-y-6">
              <h1 className="font-poster text-[3.4rem] sm:text-[5.2rem] lg:text-[6.8rem] leading-[0.87] text-[#F4EEE2]">
                RUN THE
                <br />
                ROOM.
                <br />
                <span className="inline-block bg-[#D9381E] text-[#FAF6EE] px-3 py-1 mt-1 -rotate-1 border-2 border-[#0B0A08] shadow-[5px_5px_0_0_#E6A91A]">
                  NOT THE
                </span>{' '}
                <span className="text-[#E6A91A]">CHAOS.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#D4C5A8] leading-relaxed max-w-xl">
                Built for loud auditoriums, fast QR gates, fair waitlists, and late-night hackathons — all in one sharp operations desk.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/events">
                  <Button size="lg">
                    Explore Lineup <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="secondary" size="lg">
                    Open Role Desk
                  </Button>
                </Link>
              </div>
            </div>

            {/* Right Interactive Stacked Ticket Deck */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="relative w-full max-w-sm h-[340px] sm:h-[360px]">
                {TICKET_DECK.map((t, i) => {
                  const offset = (i - activeTicket + TICKET_DECK.length) % TICKET_DECK.length;
                  const z = TICKET_DECK.length - offset;
                  const transformClass =
                    offset === 0
                      ? 'translate-x-0 translate-y-0 rotate-0 scale-100 opacity-100'
                      : offset === 1
                      ? 'translate-x-5 translate-y-5 rotate-3 scale-95 opacity-95'
                      : '-translate-x-4 translate-y-8 -rotate-3 scale-90 opacity-85';
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTicket((i + 1) % TICKET_DECK.length)}
                      style={{ zIndex: z }}
                      className={`absolute inset-0 text-left w-full p-6 border-2 border-[#0B0A08] shadow-[8px_8px_0_0_#0B0A08] transition-all duration-300 ease-out cursor-pointer flex flex-col justify-between ${t.bg} ${t.ink} ${transformClass}`}
                      aria-label={`Flip ticket ${t.title}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className={`font-mono text-[10px] font-bold uppercase tracking-widest px-2 py-1 ${t.accent}`}>
                          {t.tag}
                        </span>
                        <span className="font-mono text-[11px] font-bold opacity-85">{t.code}</span>
                      </div>

                      <div className="my-4">
                        <div className="font-poster text-4xl sm:text-5xl leading-[0.9]">{t.title}</div>
                        <div className="mt-3 font-mono text-xs font-semibold opacity-90 flex flex-wrap gap-x-4 gap-y-1">
                          <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{t.date}</span>
                          <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{t.venue}</span>
                        </div>
                      </div>

                      {/* Perforated barcode stub */}
                      <div className="pt-4 border-t-2 border-dashed border-current/40 flex items-center justify-between gap-4">
                        <div className="flex items-end gap-[3px] h-8 opacity-85" aria-hidden="true">
                          {[3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 3, 1, 2, 3, 1, 4].map((w, bi) => (
                            <span
                              key={bi}
                              className="bg-current h-full"
                              style={{ width: `${w * 2}px` }}
                            />
                          ))}
                        </div>
                        <div className="text-right font-mono text-[11px] font-bold whitespace-nowrap">
                          {t.seats}
                          <div className="text-[9px] opacity-75">TAP TO FLIP &rarr;</div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex items-center gap-2">
                {TICKET_DECK.map((t, i) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTicket(i)}
                    className={`h-2.5 transition-all border border-[#0B0A08] ${
                      activeTicket === i ? 'w-10 bg-[#E6A91A]' : 'w-4 bg-[#332F29] hover:bg-[#D9381E]'
                    }`}
                    aria-label={`Select ticket ${i + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Scrolling Festival Ticker */}
      <div className="bg-[#D9381E] text-[#FAF6EE] border-b-2 border-[#0B0A08] py-3 overflow-hidden select-none">
        <div className="marquee-track font-poster text-xl sm:text-2xl tracking-wide">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-6 pr-6">
              {item}
              <span className="inline-block h-2.5 w-2.5 bg-[#E6A91A] rotate-45" />
            </span>
          ))}
        </div>
      </div>

      {/* High-Contrast Color Block Grid (01-04) */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-b-2 border-[#0B0A08]">
        {BLOCKS.map((b) => (
          <div
            key={b.num}
            className={`p-8 sm:p-10 border-b lg:border-b-0 lg:border-r last:border-r-0 border-[#0B0A08] flex flex-col justify-between gap-10 transition-transform hover:-translate-y-1 duration-150 ${b.bg}`}
          >
            <div className="flex items-start justify-between">
              <span className="font-poster text-6xl leading-none opacity-90">{b.num}</span>
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest border-[1.5px] border-current px-2 py-0.5">
                {b.tag}
              </span>
            </div>
            <div>
              <h3 className="font-poster text-2xl sm:text-3xl leading-[0.95]">{b.title}</h3>
              <p className="text-sm mt-3 opacity-90 leading-relaxed">{b.text}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Aged Cream Band — Interactive Role Desk Switcher */}
      <section className="bg-[#F4EEE2] text-[#11100E] border-b-2 border-[#11100E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9381E] mb-2">
                Five Separate Desks
              </div>
              <h2 className="font-poster text-4xl sm:text-6xl leading-[0.9]">
                BUILT FOR EVERY
                <br />
                HAND IN THE ROOM.
              </h2>
            </div>

            {/* Interactive Tab Pills */}
            <div className="flex flex-wrap gap-2">
              {ROLE_TABS.map((tab, idx) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveRoleIdx(idx)}
                  className={`inline-flex items-center gap-2 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider border-2 border-[#11100E] transition-all cursor-pointer ${
                    activeRoleIdx === idx
                      ? 'bg-[#11100E] text-[#E6A91A] shadow-[3px_3px_0_0_#D9381E] -translate-y-0.5'
                      : 'bg-white text-[#11100E] hover:bg-[#E6A91A]'
                  }`}
                >
                  {tab.icon}
                  {tab.key}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Role Card Preview */}
          <div className="cream-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 p-8 sm:p-10 space-y-5 bg-white">
              <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 bg-[#E6A91A] text-[#11100E] border-[1.5px] border-[#11100E]">
                {activeRole.badge}
              </span>
              <h3 className="font-poster text-3xl sm:text-4xl text-[#11100E] leading-[0.95]">
                {activeRole.headline}
              </h3>
              <ul className="space-y-3 pt-1">
                {activeRole.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-sm font-medium text-[#2E2A24]">
                    <CheckCircle2 className="h-4 w-4 text-[#1F6E4A] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-3">
                <Link to="/login">
                  <Button size="lg">
                    Enter {activeRole.key} Desk <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>

            <div className={`lg:col-span-5 p-8 sm:p-10 text-[#FAF6EE] flex flex-col justify-between gap-8 border-t-2 lg:border-t-0 lg:border-l-2 border-[#11100E] ${activeRole.accent}`}>
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-widest opacity-85">
                <span>DESK PREVIEW</span>
                <Clock className="h-4 w-4" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[activeRole.statA, activeRole.statB, activeRole.statC].map((st) => (
                  <div key={st.label} className="bg-black/25 border border-white/25 p-3">
                    <div className="font-mono text-[9px] font-bold uppercase tracking-wider opacity-80">{st.label}</div>
                    <div className="font-poster text-xl sm:text-2xl mt-1 tabular-nums">{st.value}</div>
                  </div>
                ))}
              </div>
              <div className="pt-4 border-t border-dashed border-white/35 font-mono text-xs flex items-center justify-between">
                <span>ROLE: {activeRole.key.toUpperCase()}</span>
                <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> RBAC ENFORCED</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Lineup — Live API or Rich Fallback Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-4 border-b border-[#2E2A24]">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#E6A91A] mb-1.5">
              On the Calendar
            </div>
            <h2 className="font-poster text-4xl sm:text-5xl text-[#F4EEE2]">FEATURED LINEUP</h2>
          </div>
          <Link
            to="/events"
            className="font-mono text-xs font-bold uppercase tracking-wider text-[#F4EEE2] hover:text-[#E6A91A] inline-flex items-center gap-1.5"
          >
            Full Calendar <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(events.length > 0
            ? events.map((ev) => {
                const cat = typeof ev.categoryId === 'object' ? (ev.categoryId as Category) : null;
                return {
                  _id: ev._id,
                  slug: ev.slug,
                  title: ev.title,
                  description: ev.description,
                  category: cat?.name || 'EVENT',
                  banner: getBannerClass(cat?.colorToken),
                  status: ev.status,
                  type: ev.participationType === 'team' ? 'TEAM' : 'SOLO',
                  date: formatDate(ev.eventDate),
                  venue: ev.venue,
                  reserved: ev.reservedSeats,
                  cap: ev.maxCapacity,
                  unit: ev.capacityUnit === 'TEAM' ? 'TEAMS' : 'SEATS',
                  isDemo: ev.isDemoData,
                  posterEndpoint: ev.posterEndpoint,
                };
              })
            : FALLBACK_LINEUP.map((f) => ({ ...f, isDemo: true, posterEndpoint: null }))
          ).map((ev) => {
            const util = ev.cap > 0 ? Math.min(100, Math.round((ev.reserved / ev.cap) * 100)) : 0;
            return (
              <Link key={ev._id} to={`/events/${ev.slug}`} className="group block">
                <div className="poster-card poster-card-hover rounded-sm overflow-hidden h-full flex flex-col">
                  <div className={`h-40 p-5 flex flex-col justify-between text-[#FAF6EE] relative border-b-2 border-[#0B0A08] ${ev.banner}`}>
                    {ev.posterEndpoint && (
                      <img src={ev.posterEndpoint} alt={ev.title} className="absolute inset-0 w-full h-full object-cover" />
                    )}
                    <div className="relative flex justify-between items-start gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 bg-[#0B0A08]/85 text-[#F4EEE2]">
                        {ev.category}
                      </span>
                      {ev.isDemo && <DemoBadge compact />}
                    </div>
                    <h3 className="relative font-poster text-3xl leading-none tracking-wide group-hover:text-[#F3C959] transition">
                      {ev.title}
                    </h3>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge status={ev.status} />
                        <Badge>{ev.type}</Badge>
                      </div>
                      <p className="text-xs text-[#B5AB9A] line-clamp-2 leading-relaxed">{ev.description}</p>
                      <div className="space-y-1 font-mono text-[11px] text-[#D4C5A8]">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#E6A91A]" />
                          {ev.date}
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <MapPin className="h-3.5 w-3.5 text-[#D9381E] shrink-0" />
                          <span className="truncate">{ev.venue}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-dashed border-[#4A443B]">
                      <div className="flex justify-between font-mono text-[11px] font-semibold mb-1.5 tabular-nums">
                        <span className="text-[#F4EEE2]">{ev.reserved} / {ev.cap} {ev.unit}</span>
                        <span className={util >= 100 ? 'text-[#E6A91A]' : 'text-[#4CC28C]'}>{util}% FULL</span>
                      </div>
                      <div className="h-2 bg-[#0B0A08] border border-[#332F29] overflow-hidden">
                        <div
                          className={`h-full ${util >= 100 ? 'bg-[#E6A91A]' : 'bg-[#1F6E4A]'}`}
                          style={{ width: `${util}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Bold Ochre Closing CTA */}
      <section className="bg-[#E6A91A] text-[#11100E] border-y-2 border-[#0B0A08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <h3 className="font-poster text-4xl sm:text-5xl leading-[0.9]">READY FOR SHOWTIME?</h3>
            <p className="text-sm text-[#2E2610] mt-2 max-w-lg font-medium">
              Grab a student account, test your team code, or open an organizer desk in seconds.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/register">
              <Button size="lg" variant="primary">Create Account</Button>
            </Link>
            <Link to="/verify">
              <button
                type="button"
                className="px-6 py-3 bg-[#11100E] text-[#F4EEE2] font-mono text-xs font-bold uppercase tracking-wider border-[1.5px] border-[#11100E] hover:bg-[#1F6E4A] shadow-[4px_4px_0_0_#FAF6EE] transition"
              >
                Verify Certificate
              </button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
