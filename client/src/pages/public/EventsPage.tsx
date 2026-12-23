import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BadgeCheck, Calendar, MapPin, Search, Users } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDate, getBannerClass } from '../../lib/format';
import { Category, Club, EventItem } from '../../types';
import { Badge, Button, Card, EmptyState, ErrorState, inputCls, PageHeader, Skeleton } from '../../components/ui';
import { DemoBadge } from '../../components/common/Shared';
import { Reveal3D, TiltCard3D } from '../../components/common/Motion3D';

const TIME_WINDOWS = [
  { key: '', label: 'All Events' },
  { key: 'today', label: 'Happening Today' },
  { key: 'week', label: 'This Week' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
];

export function EventsPage() {
  const [searchParams] = useSearchParams();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [club, setClub] = useState(searchParams.get('club') || '');
  const [timeWindow, setTimeWindow] = useState(searchParams.get('timeWindow') || '');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data?.data || [])).catch(() => {});
    api.get('/clubs').then((res) => setClubs(res.data?.data || [])).catch(() => {});
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '9' });
      if (search.trim()) params.set('search', search.trim());
      if (category) params.set('category', category);
      if (club) params.set('club', club);
      if (timeWindow) params.set('timeWindow', timeWindow);
      const res = await api.get(`/events?${params.toString()}`);
      setEvents(res.data?.data || []);
      setTotalPages(res.data?.meta?.totalPages || 1);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => void fetchEvents(), 180);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category, club, timeWindow, page]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <PageHeader
        title="Campus Events"
        subtitle="Everything happening across VIT-AP clubs — updated directly by club admins."
      />

      {/* Quick Time Pills */}
      <div className="flex flex-wrap gap-2 mb-5">
        {TIME_WINDOWS.map((tw) => (
          <button
            key={tw.key || 'all'}
            onClick={() => { setTimeWindow(tw.key); setPage(1); }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
              timeWindow === tw.key
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-white text-[#334155] border-[#E2E8F0] hover:border-[#0F172A]'
            }`}
          >
            {tw.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <Card className="p-4 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search title or venue..."
              className={`${inputCls} pl-9`}
            />
          </div>
          <select value={club} onChange={(e) => { setClub(e.target.value); setPage(1); }} className={inputCls} aria-label="Filter by club">
            <option value="">All Campus Clubs</option>
            {clubs.map((c) => <option key={c._id} value={c.slug}>{c.name}</option>)}
          </select>
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className={inputCls} aria-label="Filter by category">
            <option value="">All Categories</option>
            {categories.map((c) => <option key={c._id} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
      </Card>

      {error && <ErrorState message={error} onRetry={fetchEvents} />}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-80" />)}
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          title="No matching events found"
          description="Try clearing your search or switching to All Events."
          action={
            <Button variant="outline" size="sm" onClick={() => { setSearch(''); setCategory(''); setClub(''); setTimeWindow(''); setPage(1); }}>
              Reset Filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 perspective-1200">
            {events.map((ev, idx) => {
              const cat = typeof ev.categoryId === 'object' ? (ev.categoryId as Category) : null;
              const clubObj = typeof ev.clubId === 'object' && ev.clubId ? (ev.clubId as Club) : null;
              const pct = ev.maxCapacity > 0 ? Math.min(100, Math.round((ev.reservedSeats / ev.maxCapacity) * 100)) : 0;
              return (
                <Reveal3D key={ev._id} delay={(idx % 3) * 85} className="h-full">
                  <TiltCard3D maxTilt={6} className="h-full rounded-2xl">
                    <Link to={`/events/${ev.slug}`} className="group block h-full">
                      <Card className="overflow-hidden h-full flex flex-col hover:border-indigo-300 hover:shadow-hover">
                        <div className={`h-36 p-5 flex flex-col justify-between text-white relative ${getBannerClass(cat?.colorToken)}`}>
                          {ev.posterEndpoint && <img src={ev.posterEndpoint} alt={ev.title} className="absolute inset-0 w-full h-full object-cover" />}
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                          <div className="relative flex justify-between items-start gap-2">
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/95 text-[#0F172A]">
                              {cat?.name || 'Event'}
                            </span>
                            {ev.isDemoData && <DemoBadge compact />}
                          </div>
                          <h3 className="relative font-display text-xl font-bold leading-tight group-hover:text-indigo-200 transition">{ev.title}</h3>
                        </div>

                        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#0F172A] inline-flex items-center gap-1 truncate">
                                <BadgeCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                                <span className="truncate">{clubObj?.name || 'Campus Event'}</span>
                              </span>
                              <Badge status={ev.status} />
                            </div>
                            <p className="text-xs text-[#475569] line-clamp-2">{ev.description}</p>
                            <div className="space-y-1 text-xs text-[#64748B]">
                              <div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-indigo-500" /> {formatDate(ev.eventDate)} &bull; {ev.startTime}</div>
                              <div className="flex items-center gap-1.5 truncate"><MapPin className="h-3.5 w-3.5 text-rose-500 shrink-0" /> {ev.venue}</div>
                              <div className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-slate-400" /> {ev.reservedSeats} / {ev.maxCapacity} {ev.capacityUnit === 'TEAM' ? 'teams' : 'seats'}</div>
                            </div>
                          </div>
                          <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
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
                      </Card>
                    </Link>
                  </TiltCard3D>
                </Reveal3D>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <span className="text-xs font-medium text-[#64748B] px-3 tabular-nums">Page {page} of {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
