import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Calendar,
  Compass,
  FileSpreadsheet,
  Flame,
  MapPin,
  QrCode,
  Search,
  SlidersHorizontal,
  Sparkles,
  Ticket,
  Users,
  Zap,
} from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, getBannerClass } from '../../lib/format';
import { Category, Club, EventItem } from '../../types';
import { Badge, Button, Card } from '../../components/ui';
import { DemoBadge } from '../../components/common/Shared';
import {
  AnimatedCounter,
  CursorSpotlight,
  MagneticWrap,
  Reveal3D,
  ScrollKineticBand,
  TiltCard3D,
  useHeroScrollRatio,
  useScrollParallax,
} from '../../components/common/Motion3D';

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
    month: 'JAN',
    day: '18',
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
    month: 'JAN',
    day: '25',
    venue: 'AB1 Innovation Labs',
    reserved: 11,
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
    month: 'FEB',
    day: '04',
    venue: 'CB-305 Systems Lab',
    reserved: 28,
    cap: 60,
    unit: 'seats',
    description: 'Hands-on containers, CI/CD, and cloud observability lab open to all branches.',
  },
];

const CLUB_GRADIENTS = [
  'from-indigo-500 to-violet-600',
  'from-rose-500 to-orange-500',
  'from-emerald-500 to-teal-600',
  'from-sky-500 to-indigo-600',
];

const FALLBACK_CLUBS = [
  { _id: 'c1', slug: 'newspaper-club', name: 'Newspaper Club', tagline: 'Campus journalism, editorial stories & photography', events: 1 },
  { _id: 'c2', slug: 'chaitra-telugu-association', name: 'Chaitra Telugu Association', tagline: 'Telugu literature, cinema, music & cultural nights', events: 1 },
  { _id: 'c3', slug: 'iete-vitap', name: 'IETE VIT-AP Chapter', tagline: 'Electronics, embedded systems & IoT hardware sprints', events: 1 },
  { _id: 'c4', slug: 'null-chapter', name: 'Null Chapter', tagline: 'Cybersecurity labs, CTFs & AppSec briefings', events: 1 },
  { _id: 'c5', slug: 'csi-chapter', name: 'CSI Chapter', tagline: 'System design, cloud workshops & full-stack jams', events: 1 },
  { _id: 'c6', slug: 'codecraft-club', name: 'CodeCraft Club', tagline: 'Competitive coding & systems nights', events: 2 },
  { _id: 'c7', slug: 'gdg-vitap', name: 'Google Developer Group VIT-AP', tagline: 'Cloud, AI/ML study jams & labs', events: 2 },
  { _id: 'c8', slug: 'robotics-makers', name: 'Robotics & Makers Society', tagline: 'Autonomous bots & hardware prototypes', events: 1 },
];

const TICKER_ITEMS = [
  'Hackathons',
  'Coding Contests',
  'AI & Cloud Workshops',
  'Design Bootcamps',
  'Custom Registration Forms',
  'Instant QR Passes',
  'One-Click Excel & PDF Export',
  'Live Seat Tracking',
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Discover every club event',
    desc: 'Filter by today, this week, upcoming, or your favorite VIT-AP club — zero buried WhatsApp posters.',
    icon: <Compass className="h-5 w-5" />,
    accent: 'from-indigo-500 to-violet-600',
    glow: 'shadow-indigo-500/25',
  },
  {
    step: '02',
    title: 'Register with custom forms',
    desc: 'Clubs build tailored fields in seconds. Students submit once, get instant confirmation or smart waitlist status.',
    icon: <Zap className="h-5 w-5" />,
    accent: 'from-rose-500 to-orange-500',
    glow: 'shadow-rose-500/25',
  },
  {
    step: '03',
    title: 'Scan QR & export cleanly',
    desc: 'Participants carry instant QR passes while clubs export filtered rosters in Excel (.xlsx), CSV, or PDF anytime.',
    icon: <FileSpreadsheet className="h-5 w-5" />,
    accent: 'from-emerald-500 to-teal-600',
    glow: 'shadow-emerald-500/25',
  },
];

function extractDateChip(dateStr: string) {
  const parts = dateStr.replace(',', '').split(' ').filter(Boolean);
  if (parts.length >= 2) {
    const day = parts.find((p) => /^\d{1,2}$/.test(p)) || '•';
    const month = (parts.find((p) => /^[A-Za-z]{3,}$/.test(p)) || 'EVT').slice(0, 3).toUpperCase();
    return { month, day };
  }
  return { month: 'EVT', day: '•' };
}

export function LandingPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);

  // GPU-accelerated scroll parallax & depth ratio
  const gridParallax = useScrollParallax(0.18, 90);
  const heroCardParallax = useScrollParallax(-0.1, 60);
  const orbParallax = useScrollParallax(0.12, 80);
  const heroRatio = useHeroScrollRatio();

  useEffect(() => {
    api.get('/events?limit=3&sort=popular').then((r) => setEvents(r.data?.data || [])).catch(() => {});
    api.get('/clubs').then((r) => setClubs(r.data?.data || [])).catch(() => {});
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(search.trim() ? `/events?search=${encodeURIComponent(search.trim())}` : '/events');
  };

  const displayEvents =
    events.length > 0
      ? events.map((ev) => {
          const cat = typeof ev.categoryId === 'object' ? (ev.categoryId as Category) : null;
          const club = typeof ev.clubId === 'object' && ev.clubId ? (ev.clubId as Club) : null;
          const formatted = formatDate(ev.eventDate);
          const chip = extractDateChip(formatted);
          return {
            _id: ev._id,
            slug: ev.slug,
            title: ev.title,
            club: club?.name || 'Campus Club',
            category: cat?.name || 'Event',
            banner: getBannerClass(cat?.colorToken),
            status: ev.status,
            date: formatted,
            month: chip.month,
            day: chip.day,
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

  const spotlight = displayEvents[0];
  const spotlightPct = spotlight.cap > 0 ? Math.min(100, Math.round((spotlight.reserved / spotlight.cap) * 100)) : 0;

  return (
    <div className="overflow-x-clip">
      {/* DRAMATIC 3D AURORA MESH HERO */}
      <section className="hero-mesh relative overflow-hidden border-b border-white/10 text-white">
        {/* Parallax architectural grid */}
        <div
          className="hero-grid absolute inset-0 opacity-60 pointer-events-none will-change-transform"
          style={{ transform: `translate3d(0, ${gridParallax}px, 0)` }}
        />

        {/* Ambient floating aurora orbs with scroll parallax */}
        <div
          className="absolute inset-0 pointer-events-none overflow-hidden will-change-transform"
          style={{ transform: `translate3d(0, ${orbParallax}px, 0)` }}
          aria-hidden="true"
        >
          <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-indigo-500/35 blur-[100px] animate-orb-a" />
          <div className="absolute top-12 right-12 h-96 w-96 rounded-full bg-rose-500/25 blur-[110px] animate-orb-b" />
          <div className="absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-violet-600/30 blur-[100px] animate-orb-c" />
        </div>

        <CursorSpotlight />

        <div
          className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24 will-change-transform"
          style={{
            transform: `translate3d(0, ${(heroRatio * 28).toFixed(1)}px, 0) scale(${(1 - heroRatio * 0.035).toFixed(3)})`,
            opacity: Number((1 - heroRatio * 0.28).toFixed(3)),
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Copy & Search */}
            <div className="lg:col-span-7">
              <div className="hero-enter inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-indigo-100 mb-6">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                </span>
                VIT-AP University &bull; Live Campus Events Hub
              </div>

              <h1 className="hero-enter-delay-1 font-display text-4xl sm:text-5xl lg:text-[4.25rem] font-extrabold leading-[1.02] tracking-tight text-white">
                Where campus life
                <br />
                actually <span className="text-gradient-pulse">happens.</span>
              </h1>

              <p className="hero-enter-delay-2 mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Every club event, poster, workshop, and hackathon at VIT-AP — live in one place. Register in seconds, grab your QR pass, and never miss out again.
              </p>

              {/* Glassmorphic Search Bar */}
              <form
                onSubmit={handleSearch}
                className="hero-enter-delay-2 mt-8 p-1.5 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-xl flex flex-col sm:flex-row gap-2 max-w-xl shadow-2xl shadow-indigo-950/50"
              >
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search hackathons, workshops, or clubs..."
                    className="w-full rounded-xl bg-white/5 pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-400 focus:bg-white/10 outline-none transition"
                  />
                </div>
                <MagneticWrap strength={0.18}>
                  <Button type="submit" size="lg" className="rounded-xl shadow-glow sheen-hover">
                    Explore Events <ArrowRight className="h-4 w-4" />
                  </Button>
                </MagneticWrap>
              </form>

              {/* Quick Filter Pills */}
              <div className="hero-enter-delay-3 mt-5 flex flex-wrap gap-2 text-xs">
                {[
                  { label: 'Happening Today', to: '/events?timeWindow=today', icon: <Flame className="h-3.5 w-3.5 text-rose-400" /> },
                  { label: 'This Week', to: '/events?timeWindow=week' },
                  { label: 'All Upcoming', to: '/events?timeWindow=upcoming' },
                  { label: 'Browse Clubs', to: '/clubs' },
                ].map((pill) => (
                  <Link
                    key={pill.label}
                    to={pill.to}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-slate-100 font-semibold hover:bg-white hover:text-[#0F172A] hover:-translate-y-0.5 transition-all"
                  >
                    {pill.icon}
                    {pill.label}
                  </Link>
                ))}
              </div>

              {/* Crisp Animated Counter Stats */}
              <div className="hero-enter-delay-3 mt-10 pt-7 border-t border-white/10 grid grid-cols-3 gap-6 max-w-lg">
                <div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                    <AnimatedCounter target={displayClubs.length} suffix="+" />
                  </div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">Verified Clubs</div>
                </div>
                <div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                    <AnimatedCounter target={100} suffix="%" />
                  </div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">Custom Forms</div>
                </div>
                <div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                    <AnimatedCounter target={3} suffix=" Formats" duration={900} />
                  </div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">XLSX &bull; CSV &bull; PDF</div>
                </div>
              </div>
            </div>

            {/* Right Interactive 3D Floating Event Card Showcase */}
            <div
              className="lg:col-span-5 relative flex justify-center lg:justify-end perspective-1200 will-change-transform"
              style={{ transform: `translate3d(0, ${heroCardParallax}px, 0)` }}
            >
              <TiltCard3D maxTilt={11} className="w-full max-w-sm rounded-3xl">
                <div className="relative w-full preserve-3d">
                  {/* Soft Glow Halo */}
                  <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-indigo-500/40 via-purple-500/25 to-rose-500/35 blur-2xl pointer-events-none" />

                  {/* Main Card */}
                  <Link
                    to={`/events/${spotlight.slug}`}
                    className="block relative rounded-3xl bg-[#0F172A]/90 border border-white/20 backdrop-blur-xl overflow-hidden shadow-2xl animate-float group"
                  >
                    <div className={`h-44 p-5 flex flex-col justify-between relative ${spotlight.banner}`}>
                      {spotlight.posterEndpoint && (
                        <img src={spotlight.posterEndpoint} alt={spotlight.title} className="absolute inset-0 w-full h-full object-cover" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
                      <div className="relative flex justify-between items-start">
                        <span className="px-3 py-1 rounded-full bg-white/95 text-[#0F172A] text-[11px] font-bold shadow">
                          {spotlight.category}
                        </span>
                        <div className="rounded-xl bg-white/95 text-[#0F172A] px-2.5 py-1 text-center leading-none shadow">
                          <div className="text-[9px] font-bold text-indigo-600 tracking-wider">{spotlight.month}</div>
                          <div className="font-display font-extrabold text-base mt-0.5">{spotlight.day}</div>
                        </div>
                      </div>
                      <div className="relative">
                        <div className="text-[11px] font-semibold text-indigo-200 inline-flex items-center gap-1">
                          <Sparkles className="h-3 w-3" /> Trending on campus
                        </div>
                        <h3 className="font-display text-2xl font-bold text-white leading-tight group-hover:text-indigo-200 transition">
                          {spotlight.title}
                        </h3>
                      </div>
                    </div>
                    <div className="p-5 space-y-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                          <BadgeCheck className="h-4 w-4 text-emerald-400" />
                          {spotlight.club}
                        </span>
                        <span className="text-slate-400 truncate max-w-[140px]">{spotlight.venue}</span>
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] font-semibold text-slate-300 mb-1.5 tabular-nums">
                          <span>{spotlight.reserved} / {spotlight.cap} {spotlight.unit}</span>
                          <span className="text-emerald-400">{spotlightPct}% full</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-purple-400 to-rose-400"
                            style={{ width: `${spotlightPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </Link>

                  {/* Floating 3D Depth Chip Top-Left */}
                  <div className="hidden sm:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white text-[#0F172A] shadow-2xl shadow-slate-950/35 border border-slate-100 absolute -left-8 top-28 animate-float-delayed translate-z-16">
                    <div className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <QrCode className="h-4 w-4" />
                    </div>
                    <div className="leading-tight">
                      <div className="text-[11px] font-bold">QR Pass Ready</div>
                      <div className="text-[10px] text-slate-500">Instant gate check-in</div>
                    </div>
                  </div>

                  {/* Floating 3D Depth Chip Bottom-Right */}
                  <div className="hidden sm:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white text-[#0F172A] shadow-2xl shadow-slate-950/35 border border-slate-100 absolute -right-6 -bottom-5 translate-z-10">
                    <div className="h-8 w-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <FileSpreadsheet className="h-4 w-4" />
                    </div>
                    <div className="leading-tight">
                      <div className="text-[11px] font-bold">Club Exports</div>
                      <div className="text-[10px] text-slate-500">Excel, CSV &amp; PDF</div>
                    </div>
                  </div>
                </div>
              </TiltCard3D>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE CAMPUS MARQUEE TICKER */}
      <div className="bg-white border-b border-slate-200/80 py-3.5 overflow-hidden">
        <div className="animate-marquee flex items-center gap-8 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <span key={`${item}-${idx}`} className="inline-flex items-center gap-3 whitespace-nowrap">
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-rose-500" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* FEATURED EVENTS FEED WITH 3D SCROLL REVEAL & TILT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <Reveal3D>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
                <Flame className="h-3.5 w-3.5 text-rose-500" /> Featured on Campus
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] mt-3 tracking-tight">
                Don&apos;t miss what&apos;s <span className="text-gradient-indigo">coming up</span>
              </h2>
            </div>
            <Link to="/events">
              <Button variant="outline" size="sm">
                View All Events <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </Reveal3D>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7 perspective-1200">
          {displayEvents.map((ev, idx) => {
            const pct = ev.cap > 0 ? Math.min(100, Math.round((ev.reserved / ev.cap) * 100)) : 0;
            return (
              <Reveal3D key={ev._id} delay={idx * 110} className="h-full">
                <TiltCard3D maxTilt={7} className="h-full rounded-2xl">
                  <Link to={`/events/${ev.slug}`} className="group block h-full">
                    <Card className="overflow-hidden h-full flex flex-col hover:border-indigo-300 hover:shadow-hover">
                      <div className={`h-44 p-5 flex flex-col justify-between text-white relative ${ev.banner}`}>
                        {ev.posterEndpoint && (
                          <img src={ev.posterEndpoint} alt={ev.title} className="absolute inset-0 w-full h-full object-cover" />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
                        <div className="relative flex justify-between items-start gap-2">
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/95 text-[#0F172A] shadow-sm">
                            {ev.category}
                          </span>
                          <div className="flex items-center gap-2">
                            {ev.isDemo && <DemoBadge compact />}
                            <div className="rounded-xl bg-white/95 text-[#0F172A] px-2.5 py-1 text-center leading-none shadow-sm">
                              <div className="text-[9px] font-bold text-indigo-600">{ev.month}</div>
                              <div className="font-display font-extrabold text-sm mt-0.5">{ev.day}</div>
                            </div>
                          </div>
                        </div>
                        <h3 className="relative font-display text-2xl font-bold leading-tight group-hover:text-indigo-200 transition">
                          {ev.title}
                        </h3>
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#0F172A] inline-flex items-center gap-1.5">
                              <BadgeCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                              <span className="truncate">{ev.club}</span>
                            </span>
                            <Badge status={ev.status} />
                          </div>
                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{ev.description}</p>
                          <div className="space-y-1.5 text-xs text-slate-500 pt-1">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-3.5 w-3.5 text-indigo-500" /> {ev.date}
                            </div>
                            <div className="flex items-center gap-2 truncate">
                              <MapPin className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                              <span className="truncate">{ev.venue}</span>
                            </div>
                          </div>
                        </div>

                        <div className="pt-3.5 border-t border-slate-100">
                          <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1.5 tabular-nums">
                            <span>{ev.reserved} / {ev.cap} {ev.unit}</span>
                            <span className={pct >= 100 ? 'text-amber-600' : 'text-indigo-600'}>{pct}% filled</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                pct >= 100
                                  ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                                  : 'bg-gradient-to-r from-indigo-500 to-violet-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </Card>
                  </Link>
                </TiltCard3D>
              </Reveal3D>
            );
          })}
        </div>
      </section>

      {/* SCROLL-LINKED KINETIC TYPOGRAPHY RIBBON */}
      <div className="py-6 sm:py-8 space-y-2 overflow-hidden border-t border-slate-200/70 bg-gradient-to-b from-[#F6F7FB] to-white">
        <ScrollKineticBand
          items={['DISCOVER', 'REGISTER', 'CHECK IN', 'EXPORT']}
          direction={-1}
        />
        <ScrollKineticBand
          items={['HACKATHONS', 'WORKSHOPS', 'CULTURAL NIGHTS', 'CTF LABS']}
          direction={1}
        />
      </div>

      {/* 3D SCROLL-CHOREOGRAPHED WORKFLOW SECTION */}
      <section className="relative bg-[#0B1020] text-white py-16 lg:py-20 overflow-hidden border-y border-white/10">
        <div className="hero-grid absolute inset-0 opacity-35 pointer-events-none" />
        <div className="absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-indigo-500/20 blur-[90px] animate-orb-a pointer-events-none" />
        <div className="absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-rose-500/15 blur-[90px] animate-orb-b pointer-events-none" />
        <CursorSpotlight />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal3D>
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-300 bg-white/10 border border-white/15 px-3.5 py-1 rounded-full">
                <Sparkles className="h-3.5 w-3.5 text-rose-400" /> Seamless Experience
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-4 tracking-tight">
                From discovery to check-in in <span className="text-gradient-pulse">three steps</span>
              </h2>
            </div>
          </Reveal3D>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 perspective-1200">
            {WORKFLOW_STEPS.map((s, idx) => (
              <Reveal3D key={s.step} delay={idx * 120} direction="zoom" className="h-full">
                <TiltCard3D maxTilt={8} className="h-full rounded-2xl">
                  <div className="h-full rounded-2xl bg-white/[0.05] border border-white/15 backdrop-blur-lg p-7 flex flex-col justify-between gap-6 hover:border-indigo-400/50 transition-colors">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className={`h-12 w-12 rounded-2xl bg-gradient-to-br ${s.accent} text-white flex items-center justify-center shadow-lg ${s.glow}`}>
                          {s.icon}
                        </div>
                        <span className="font-mono text-2xl font-bold text-white/25">{s.step}</span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-white">{s.title}</h3>
                      <p className="text-sm text-slate-300 leading-relaxed">{s.desc}</p>
                    </div>
                  </div>
                </TiltCard3D>
              </Reveal3D>
            ))}
          </div>
        </div>
      </section>

      {/* ACTIVE CAMPUS CLUBS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <Reveal3D>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                <Users className="h-3.5 w-3.5" /> Organizers
              </span>
              <h2 className="font-display text-3xl font-bold text-[#0F172A] mt-3 tracking-tight">
                Verified Campus Clubs
              </h2>
            </div>
            <Link to="/clubs" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1">
              Explore all clubs <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal3D>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 perspective-1200">
          {displayClubs.map((c, idx) => (
            <Reveal3D key={c._id} delay={idx * 90} className="h-full">
              <TiltCard3D maxTilt={9} className="h-full rounded-2xl">
                <Link to={`/clubs/${c.slug}`} className="block group h-full">
                  <Card className="p-5 h-full flex flex-col justify-between gap-5 hover:border-indigo-300 hover:shadow-hover">
                    <div>
                      <div
                        className={`h-12 w-12 rounded-2xl bg-gradient-to-br ${
                          CLUB_GRADIENTS[idx % CLUB_GRADIENTS.length]
                        } text-white flex items-center justify-center mb-4 font-display font-extrabold text-lg shadow-md group-hover:scale-110 transition-transform`}
                      >
                        {c.name.charAt(0)}
                      </div>
                      <h3 className="font-display text-base font-bold text-[#0F172A] group-hover:text-indigo-600 transition">
                        {c.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">{c.tagline}</p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-semibold text-indigo-600">
                      <span>{c.events} event(s)</span>
                      <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </Card>
                </Link>
              </TiltCard3D>
            </Reveal3D>
          ))}
        </div>
      </section>

      {/* HIGH-IMPACT DUAL PORTAL CTA WITH OPPOSITE 3D ENTRANCE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 perspective-1200">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Reveal3D direction="left" className="h-full">
            <TiltCard3D maxTilt={5} className="h-full rounded-2xl">
              <Card className="p-8 lg:p-10 h-full bg-white border-indigo-100 relative overflow-hidden flex flex-col justify-between gap-6">
                <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-indigo-100/70 blur-2xl pointer-events-none" />
                <div className="relative space-y-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                    <Ticket className="h-3.5 w-3.5" /> For Students
                  </span>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
                    Never miss another campus workshop.
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-md">
                    Follow the clubs you love, bookmark upcoming events, complete custom registration forms once, and keep every QR pass in one clean dashboard.
                  </p>
                </div>
                <div className="relative flex flex-wrap gap-3">
                  <MagneticWrap><Link to="/register"><Button size="lg" className="sheen-hover">Create Student Account</Button></Link></MagneticWrap>
                  <Link to="/login"><Button variant="outline" size="lg">Student Login</Button></Link>
                </div>
              </Card>
            </TiltCard3D>
          </Reveal3D>

          <Reveal3D direction="right" delay={100} className="h-full">
            <TiltCard3D maxTilt={5} className="h-full rounded-2xl">
              <div className="rounded-2xl p-8 lg:p-10 h-full hero-mesh text-white relative overflow-hidden border border-white/10 shadow-xl flex flex-col justify-between gap-6">
                <div className="hero-grid absolute inset-0 opacity-40 pointer-events-none" />
                <div className="relative space-y-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 text-rose-200 border border-white/15">
                    <Building2 className="h-3.5 w-3.5" /> For Campus Clubs
                  </span>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
                    Publish once. Export every response cleanly.
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed max-w-md">
                    Sign in with your official club email (Google or credentials), design custom registration forms, track live registrations, and download Excel, CSV, or PDF anytime.
                  </p>
                  <div className="flex flex-wrap gap-4 text-xs text-indigo-200 pt-1 font-medium">
                    <span className="inline-flex items-center gap-1.5"><SlidersHorizontal className="h-3.5 w-3.5" /> Custom Forms</span>
                    <span className="inline-flex items-center gap-1.5"><FileSpreadsheet className="h-3.5 w-3.5" /> Excel / CSV / PDF</span>
                    <span className="inline-flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> Club-Only Access</span>
                  </div>
                </div>
                <div className="relative">
                  <MagneticWrap>
                    <Link to="/login/club">
                      <Button variant="secondary" size="lg" className="sheen-hover">
                        Club Admin Login <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </MagneticWrap>
                </div>
              </div>
            </TiltCard3D>
          </Reveal3D>
        </div>
      </section>
    </div>
  );
}
