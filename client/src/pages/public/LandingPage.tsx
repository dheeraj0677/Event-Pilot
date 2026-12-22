import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Calendar, MapPin } from 'lucide-react';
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

const CHAPTERS = [
  {
    num: '01',
    title: 'SEATS LOCKED TO THE NUMBER',
    body: 'First 50 seats go to the first 50 registrations. No overselling when fifty students hit register at the exact same second.',
    tag: 'ATOMIC CAPACITY',
  },
  {
    num: '02',
    title: 'WAITLISTS THAT MOVE THEMSELVES',
    body: 'Someone drops out? The next person in line gets a timed seat offer automatically. No response before deadline, it passes straight on.',
    tag: 'AUTO PROMOTION',
  },
  {
    num: '03',
    title: 'FAST DESK CHECK-INS',
    body: 'Every confirmed spot generates a plain random QR token with no personal details tucked inside. Volunteers scan from any phone.',
    tag: 'GATE SCANNER',
  },
  {
    num: '04',
    title: 'FAIR SCORES, CLEAR TIES',
    body: 'Judges score against your rubric and lock their sheet. If two teams tie on points, your tie-breaker rule decides — never a guess.',
    tag: 'JUDGING DESK',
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
    <div className="bg-[#11100E] text-[#F4EEE2]">
      {/* Poster Hero — Charcoal Ink + Vermilion + Ochre */}
      <section className="relative border-b-2 border-[#2E2A24] overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-6 mb-8 border-b border-[#2E2A24] font-mono text-[11px] uppercase tracking-[0.18em] text-[#B5AB9A]">
            <span className="inline-flex items-center gap-2 text-[#E6A91A] font-semibold">
              <span className="inline-block h-2.5 w-2.5 bg-[#D9381E]" />
              VIT-AP Campus Event Desk
            </span>
            <span>Edition 2026 — 2027</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8">
              <h1 className="font-poster text-[3.6rem] sm:text-[5.5rem] lg:text-[7.2rem] leading-[0.88] text-[#F4EEE2] tracking-[-0.015em]">
                RUN THE
                <br />
                ROOM.
                <br />
                <span className="text-[#D9381E]">SKIP THE</span>{' '}
                <span className="text-[#E6A91A]">CHAOS.</span>
              </h1>
            </div>

            <div className="lg:col-span-4 space-y-6 lg:pb-2">
              <p className="text-base text-[#D4C5A8] leading-relaxed">
                One desk for college hackathons, workshops, and packed auditoriums. Registrations, waitlists, QR gate check-ins, shifts, and judges — all kept straight.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link to="/events">
                  <Button size="lg">
                    See Events <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" size="lg">
                    Open Portal
                  </Button>
                </Link>
              </div>
              <div className="pt-4 border-t border-[#2E2A24] flex items-center gap-6 font-mono text-[11px] text-[#B5AB9A]">
                <div>
                  <span className="block text-xl font-poster text-[#F4EEE2]">5</span>
                  ROLE DESKS
                </div>
                <div>
                  <span className="block text-xl font-poster text-[#F4EEE2]">18</span>
                  DATA TABLES
                </div>
                <div>
                  <span className="block text-xl font-poster text-[#F4EEE2]">CSV</span>
                  SAFE EXPORTS
                </div>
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
              <span className="inline-block h-2 w-2 bg-[#E6A91A]" />
            </span>
          ))}
        </div>
      </div>

      {/* Aged Cream Poster Band — How It Runs */}
      <section className="bg-[#F4EEE2] text-[#11100E] border-b-2 border-[#11100E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b-2 border-[#11100E]">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#D9381E] mb-2">
                How EventPilot Runs
              </div>
              <h2 className="font-poster text-4xl sm:text-6xl leading-[0.92]">
                NO SPREADSHEETS.
                <br />
                NO DOUBLE ENTRIES.
              </h2>
            </div>
            <p className="text-sm text-[#423C33] max-w-sm">
              Every rule is checked on the server — seats, waitlist deadlines, QR scans, and final scores.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#11100E]/20 border-b-2 border-[#11100E]">
            {CHAPTERS.slice(0, 2).map((ch) => (
              <div key={ch.num} className="py-10 md:px-8 first:md:pl-0 last:md:pr-0 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-poster text-5xl text-[#D9381E]">{ch.num}</span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest border-[1.5px] border-[#11100E] px-2.5 py-1 bg-[#E6A91A]">
                    {ch.tag}
                  </span>
                </div>
                <h3 className="font-poster text-2xl sm:text-3xl text-[#11100E]">{ch.title}</h3>
                <p className="text-sm text-[#3D372F] leading-relaxed max-w-md">{ch.body}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#11100E]/20">
            {CHAPTERS.slice(2, 4).map((ch) => (
              <div key={ch.num} className="py-10 md:px-8 first:md:pl-0 last:md:pr-0 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-poster text-5xl text-[#1F6E4A]">{ch.num}</span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest border-[1.5px] border-[#11100E] px-2.5 py-1 bg-white">
                    {ch.tag}
                  </span>
                </div>
                <h3 className="font-poster text-2xl sm:text-3xl text-[#11100E]">{ch.title}</h3>
                <p className="text-sm text-[#3D372F] leading-relaxed max-w-md">{ch.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Events — Ticket Stub Cards */}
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
          {events.map((ev) => {
            const cat = typeof ev.categoryId === 'object' ? (ev.categoryId as Category) : null;
            const util = ev.maxCapacity > 0 ? Math.min(100, Math.round((ev.reservedSeats / ev.maxCapacity) * 100)) : 0;
            return (
              <Link key={ev._id} to={`/events/${ev.slug}`} className="group block">
                <div className="poster-card poster-card-hover rounded-sm overflow-hidden h-full flex flex-col">
                  <div className={`h-36 p-5 flex flex-col justify-between text-[#FAF6EE] relative border-b-2 border-[#0B0A08] ${getBannerClass(cat?.colorToken)}`}>
                    {ev.posterEndpoint && (
                      <img src={ev.posterEndpoint} alt={ev.title} className="absolute inset-0 w-full h-full object-cover" />
                    )}
                    <div className="relative flex justify-between items-start gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 bg-[#0B0A08]/80 text-[#F4EEE2]">
                        {cat?.name || 'EVENT'}
                      </span>
                      {ev.isDemoData && <DemoBadge compact />}
                    </div>
                    <h3 className="relative font-poster text-2xl leading-none tracking-wide group-hover:text-[#F3C959] transition">
                      {ev.title}
                    </h3>
                  </div>

                  {/* Ticket stub body */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge status={ev.status} />
                        <Badge>{ev.participationType === 'team' ? 'TEAM' : 'SOLO'}</Badge>
                      </div>
                      <p className="text-xs text-[#B5AB9A] line-clamp-2 leading-relaxed">{ev.description}</p>
                      <div className="space-y-1 font-mono text-[11px] text-[#D4C5A8]">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#E6A91A]" />
                          {formatDate(ev.eventDate)}
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <MapPin className="h-3.5 w-3.5 text-[#D9381E] shrink-0" />
                          <span className="truncate">{ev.venue}</span>
                        </div>
                      </div>
                    </div>

                    {/* Perforated bottom stub */}
                    <div className="pt-4 border-t border-dashed border-[#4A443B]">
                      <div className="flex justify-between font-mono text-[11px] font-semibold mb-1.5 tabular-nums">
                        <span className="text-[#F4EEE2]">{ev.reservedSeats} / {ev.maxCapacity} {ev.capacityUnit === 'TEAM' ? 'TEAMS' : 'SEATS'}</span>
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

      {/* Role Directory Band */}
      <section className="bg-[#E6A91A] text-[#11100E] border-y-2 border-[#0B0A08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <h3 className="font-poster text-3xl sm:text-4xl leading-none">PICK YOUR DESK.</h3>
            <p className="text-sm text-[#2E2610] mt-2 max-w-lg font-medium">
              Every role logs into its own workspace — separate permissions, separate views, enforced on the backend.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {['Admin', 'Organizer', 'Student', 'Volunteer', 'Judge'].map((role) => (
              <Link
                key={role}
                to="/login"
                className="px-4 py-2.5 bg-[#11100E] text-[#F4EEE2] font-mono text-xs font-bold uppercase tracking-wider border-[1.5px] border-[#11100E] hover:bg-[#D9381E] hover:border-[#0B0A08] shadow-[3px_3px_0_0_#FAF6EE] transition"
              >
                {role}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
