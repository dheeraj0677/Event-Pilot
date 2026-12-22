import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Calendar,
  FileSpreadsheet,
  MapPin,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, getBannerClass } from '../../lib/format';
import { Category, Club, EventItem } from '../../types';
import { Badge, Button, Card } from '../../components/ui';
import { DemoBadge } from '../../components/common/Shared';

const FALLBACK_EVENTS = [
  {
    _id: 's1',
    slug: 'codeverse-2027',
    title: 'CodeVerse 2027',
    club: 'CodeCraft Club',
    category: 'Coding Contest',
    banner: 'banner-burgundy',
    status: 'full',
    date: 'Jan 2027',
    venue: 'Central Block Auditorium',
    reserved: 49,
    cap: 50,
    unit: 'seats',
    description: 'Annual coding & rapid engineering showcase with custom registration tracks and live QR check-in.',
  },
  {
    _id: 's2',
    slug: 'hacksprint-2027',
    title: 'HackSprint 2027',
    club: 'CodeCraft Club',
    category: 'Hackathon',
    banner: 'banner-teal',
    status: 'registration_open',
    date: 'Jan 2027',
    venue: 'AB1 Innovation Labs',
    reserved: 3,
    cap: 15,
    unit: 'teams',
    description: '24-hour team hackathon focused on smart campus tools, sustainability, and developer workflows.',
  },
  {
    _id: 's3',
    slug: 'cloud-native-workshop',
    title: 'Cloud Native Workshop',
    club: 'Google Developer Group VIT-AP',
    category: 'Workshop',
    banner: 'banner-navy',
    status: 'published',
    date: 'Feb 2027',
    venue: 'CB-305 Systems Lab',
    reserved: 0,
    cap: 60,
    unit: 'seats',
    description: 'Hands-on containers, CI/CD, and cloud observability lab open to all branches.',
  },
];

const FALLBACK_CLUBS = [
  { _id: 'c1', slug: 'codecraft-club', name: 'CodeCraft Club', tagline: 'Competitive coding & systems nights', events: 2 },
  { _id: 'c2', slug: 'gdg-vitap', name: 'Google Developer Group VIT-AP', tagline: 'Cloud, AI/ML study jams & labs', events: 2 },
  { _id: 'c3', slug: 'robotics-makers', name: 'Robotics & Makers Society', tagline: 'Autonomous bots & hardware prototypes', events: 1 },
  { _id: 'c4', slug: 'shutter-lens', name: 'Shutter & Lens Club', tagline: 'Photography & design bootcamps', events: 1 },
];

export function LandingPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);

  useEffect(() => {
    api.get('/events?limit=3&sort=popular').then((r) => setEvents(r.data?.data || [])).catch(() => {});
    api.get('/clubs').then((r) => setClubs(r.data?.data || [])).catch(() => {});
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(search.trim() ? `/events?search=${encodeURIComponent(search.trim())}` : '/events');
  };

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const displayEvents =
    events.length > 0
      ? events.map((ev) => {
          const cat = typeof ev.categoryId === 'object' ? (ev.categoryId as Category) : null;
          const club = typeof ev.clubId === 'object' && ev.clubId ? (ev.clubId as Club) : null;
          return {
            _id: ev._id,
            slug: ev.slug,
            title: ev.title,
            club: club?.name || 'Campus Club',
            category: cat?.name || 'Event',
            banner: getBannerClass(cat?.colorToken),
            status: ev.status,
            date: formatDate(ev.eventDate),
            venue: ev.venue,
            reserved: ev.reservedSeats,
            cap: ev.maxCapacity,
            unit: ev.capacityUnit === 'TEAM' ? 'teams' : 'seats',
            description: ev.description,
            posterEndpoint: ev.posterEndpoint,
            isDemo: ev.isDemoData,
          };
        })
      : FALLBACK_EVENTS.map((f) => ({ ...f, posterEndpoint: null as string | null, isDemo: true }));

  const displayClubs =
    clubs.length > 0
      ? clubs.slice(0, 4).map((c) => ({ _id: c._id, slug: c.slug, name: c.name, tagline: c.tagline, events: c.totalEvents || 0 }))
      : FALLBACK_CLUBS;

  return (
    <div>
      {/* Calm Editorial Masthead Hero */}
      <section className="border-b border-[#DFDDD3] bg-[#FFFFFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#686B64] mb-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF3F0] border border-[#F1C1B1] px-2.5 py-0.5 font-semibold text-[#BF5333]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#BF5333]" />
                {todayLabel}
              </span>
              <span>VIT-AP University &bull; Shared Club Calendar</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.6rem] font-semibold text-[#163A2F] leading-[1.08] tracking-tight">
              Every club. Every event.
              <br />
              One calm campus bulletin.
            </h1>

            <p className="mt-5 text-base sm:text-lg text-[#525651] leading-relaxed max-w-2xl">
              No more missing workshops buried in group chats. Discover every event happening across VIT-AP, follow your favorite clubs, and register in seconds.
            </p>

            {/* Search & Quick Date Filter */}
            <form onSubmit={handleSearch} className="mt-8 flex flex-col sm:flex-row gap-2.5 max-w-xl">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#686B64] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search hackathons, workshops, or clubs..."
                  className="w-full rounded-lg border border-[#D4D1C6] bg-[#F7F5F0] pl-10 pr-4 py-2.5 text-sm text-[#1F2421] placeholder:text-[#8A8C85] focus:bg-white focus:border-[#163A2F] outline-none transition"
                />
              </div>
              <Button type="submit" size="lg">
                Find Events
              </Button>
            </form>

            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              {[
                { label: 'Happening Today', to: '/events?timeWindow=today' },
                { label: 'This Week', to: '/events?timeWindow=week' },
                { label: 'All Upcoming', to: '/events?timeWindow=upcoming' },
                { label: 'Browse Clubs', to: '/clubs' },
              ].map((pill) => (
                <Link
                  key={pill.label}
                  to={pill.to}
                  className="px-3 py-1 rounded-full bg-[#E8EFEA] text-[#163A2F] font-medium hover:bg-[#163A2F] hover:text-white transition"
                >
                  {pill.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Events Feed */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#BF5333]">On Campus</p>
            <h2 className="font-display text-3xl font-semibold text-[#163A2F] mt-1">Featured Events</h2>
          </div>
          <Link to="/events" className="text-sm font-medium text-[#163A2F] hover:text-[#BF5333] inline-flex items-center gap-1">
            View all events <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {displayEvents.map((ev) => {
            const pct = ev.cap > 0 ? Math.min(100, Math.round((ev.reserved / ev.cap) * 100)) : 0;
            return (
              <Link key={ev._id} to={`/events/${ev.slug}`} className="group block">
                <Card className="overflow-hidden h-full flex flex-col editorial-card-hover">
                  <div className={`h-40 p-5 flex flex-col justify-between text-white relative ${ev.banner}`}>
                    {ev.posterEndpoint && (
                      <img src={ev.posterEndpoint} alt={ev.title} className="absolute inset-0 w-full h-full object-cover" />
                    )}
                    <div className="relative flex justify-between items-start gap-2">
                      <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white/90 text-[#163A2F]">
                        {ev.category}
                      </span>
                      {ev.isDemo && <DemoBadge compact />}
                    </div>
                    <h3 className="relative font-display text-2xl font-semibold leading-tight group-hover:underline">
                      {ev.title}
                    </h3>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#163A2F] inline-flex items-center gap-1">
                          <BadgeCheck className="h-3.5 w-3.5 text-[#1F5E48]" />
                          {ev.club}
                        </span>
                        <Badge status={ev.status} />
                      </div>
                      <p className="text-xs text-[#525651] line-clamp-2 leading-relaxed">{ev.description}</p>
                      <div className="space-y-1 text-xs text-[#686B64] pt-1">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#163A2F]" /> {ev.date}
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <MapPin className="h-3.5 w-3.5 text-[#BF5333] shrink-0" />
                          <span className="truncate">{ev.venue}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#ECEAE3]">
                      <div className="flex justify-between text-[11px] font-medium text-[#525651] mb-1.5 tabular-nums">
                        <span>{ev.reserved} / {ev.cap} {ev.unit}</span>
                        <span>{pct}% filled</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#ECEAE3] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${pct >= 100 ? 'bg-[#A87214]' : 'bg-[#163A2F]'}`}
                          style={{ width: `${pct}%` }}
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

      {/* Verified Clubs Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1F5E48]">Organizers</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#163A2F] mt-1">Active Campus Clubs</h2>
          </div>
          <Link to="/clubs" className="text-sm font-medium text-[#163A2F] hover:text-[#BF5333] inline-flex items-center gap-1">
            All clubs <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {displayClubs.map((c) => (
            <Link key={c._id} to={`/clubs/${c.slug}`} className="block">
              <Card className="p-5 h-full editorial-card-hover flex flex-col justify-between gap-4">
                <div>
                  <div className="h-10 w-10 rounded-lg bg-[#E8EFEA] text-[#163A2F] flex items-center justify-center mb-3 font-display font-bold">
                    {c.name.charAt(0)}
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#163A2F]">{c.name}</h3>
                  <p className="text-xs text-[#686B64] mt-1 line-clamp-2">{c.tagline}</p>
                </div>
                <div className="text-xs font-medium text-[#1F5E48]">{c.events} event(s) listed &rarr;</div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Built for Both Sides — Calm Split Band */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-8 bg-[#FFFFFF] flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#E8EFEA] text-[#163A2F]">
                For Students
              </span>
              <h3 className="font-display text-2xl font-semibold text-[#163A2F]">
                Never miss another campus workshop.
              </h3>
              <p className="text-sm text-[#525651] leading-relaxed">
                Follow the clubs you care about, save upcoming events, fill simple registration forms once, and keep your QR entry passes handy.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link to="/register"><Button>Create Student Account</Button></Link>
              <Link to="/login"><Button variant="outline">Student Login</Button></Link>
            </div>
          </Card>

          <Card className="p-8 bg-[#163A2F] text-white border-[#163A2F] flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15 text-[#F1C1B1]">
                For Campus Clubs
              </span>
              <h3 className="font-display text-2xl font-semibold text-white">
                Publish once. Export every response cleanly.
              </h3>
              <p className="text-sm text-[#DCE6E0] leading-relaxed">
                Sign in with your official club email (Google or credentials), build custom registration forms, track live counts, and export Excel, CSV, or PDF anytime.
              </p>
              <div className="flex flex-wrap gap-4 text-xs text-[#BDD0C4] pt-1">
                <span className="inline-flex items-center gap-1.5"><SlidersHorizontal className="h-3.5 w-3.5" /> Custom Forms</span>
                <span className="inline-flex items-center gap-1.5"><FileSpreadsheet className="h-3.5 w-3.5" /> Excel / CSV / PDF</span>
                <span className="inline-flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> Club-Only Access</span>
              </div>
            </div>
            <div>
              <Link to="/login/club">
                <Button variant="secondary">Club Admin Login <ArrowRight className="h-4 w-4" /></Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
