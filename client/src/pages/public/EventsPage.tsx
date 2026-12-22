import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Search, Users } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDate, getBannerClass } from '../../lib/format';
import { Category, EventItem } from '../../types';
import { Badge, Button, Card, EmptyState, ErrorState, inputCls, PageHeader, Skeleton } from '../../components/ui';
import { DemoBadge } from '../../components/common/Shared';

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [participationType, setParticipationType] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data?.data || []))
      .catch(() => {});
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '9' });
      if (search.trim()) params.set('search', search.trim());
      if (category) params.set('category', category);
      if (status) params.set('status', status);
      if (participationType) params.set('participationType', participationType);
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
    const t = setTimeout(() => void fetchEvents(), 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category, status, participationType, page]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <PageHeader
        title="Discover Campus Events"
        subtitle="Browse competitions, hackathons, workshops, and showcases across VIT-AP University."
      />

      {/* Filter Toolbar */}
      <Card className="p-4 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, venue..."
              className={`${inputCls} pl-9`}
            />
          </div>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className={inputCls}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={inputCls}
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            <option value="registration_open">Registration Open</option>
            <option value="full">Full (Waitlist Open)</option>
            <option value="published">Opening Soon</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select
            value={participationType}
            onChange={(e) => {
              setParticipationType(e.target.value);
              setPage(1);
            }}
            className={inputCls}
            aria-label="Filter by format"
          >
            <option value="">Individual &amp; Team</option>
            <option value="individual">Individual Only</option>
            <option value="team">Team Only</option>
          </select>
        </div>
      </Card>

      {error && <ErrorState message={error} onRetry={fetchEvents} />}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-80 rounded-xl" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          title="No matching events found"
          description="Try clearing your search query or adjusting the category and status filters."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch('');
                setCategory('');
                setStatus('');
                setParticipationType('');
                setPage(1);
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                      <h3 className="relative font-display font-bold text-lg leading-tight group-hover:underline">
                        {ev.title}
                      </h3>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge status={ev.status} />
                          <Badge>{ev.participationType === 'team' ? `Team (${ev.minTeamSize}-${ev.maxTeamSize})` : 'Individual'}</Badge>
                          {ev.resultsPublished && <Badge status="completed">Results Live</Badge>}
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2">{ev.description}</p>
                        <div className="space-y-1 pt-1 text-xs text-slate-500">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatDate(ev.eventDate)} &bull; {ev.startTime}–{ev.endTime}
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{ev.venue}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5" />
                            {ev.reservedSeats} / {ev.maxCapacity} {ev.capacityUnit === 'TEAM' ? 'teams' : 'seats'}
                            {ev.informationalFee > 0 ? ` • Info Fee: ₹${ev.informationalFee}` : ' • Free'}
                          </div>
                        </div>
                      </div>

                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${util >= 100 ? 'bg-amber-400' : 'bg-gradient-to-r from-cyan-400 to-emerald-400'}`}
                          style={{ width: `${util}%` }}
                        />
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="text-xs font-medium text-slate-600 px-3 tabular-nums">
                Page {page} of {totalPages}
              </span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
