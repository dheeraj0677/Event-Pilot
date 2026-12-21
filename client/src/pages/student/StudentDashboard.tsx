import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Bell, Calendar, Clock, QrCode, Ticket, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatCountdown, formatDate } from '../../lib/format';
import { EventItem, Registration } from '../../types';
import { Badge, Button, Card, EmptyState, PageHeader, PageSkeleton, StatCard } from '../../components/ui';
import { DemoBadge } from '../../components/common/Shared';

export function StudentDashboard() {
  const { user } = useAuth();
  const [regs, setRegs] = useState<Registration[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [rRes, eRes, nRes] = await Promise.all([
        api.get('/registrations/mine'),
        api.get('/events?upcoming=true&limit=3'),
        api.get('/notifications?limit=1'),
      ]);
      setRegs(rRes.data.data || []);
      setEvents(eRes.data.data || []);
      setUnread(nRes.data.data?.unreadCount || 0);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <PageSkeleton />;

  const confirmed = regs.filter((r) => r.status === 'confirmed' || r.status === 'attended').length;
  const attended = regs.filter((r) => r.status === 'attended').length;
  const activeOffers = regs.filter((r) => r.waitlistEntry?.status === 'offered');

  const respondOffer = async (entryId: string, action: 'accept' | 'decline') => {
    try {
      await api.post(`/waitlist/${entryId}/${action}`);
      toast.success(action === 'accept' ? 'Seat confirmed! Your QR pass is ready.' : 'Waitlist offer declined.');
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.name.split(' ')[0]}`}
        subtitle="Track registrations, respond to waitlist offers, and access your QR passes."
        actions={
          <Link to="/events">
            <Button size="sm">
              Browse Events <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />

      {activeOffers.length > 0 && (
        <div className="space-y-3">
          {activeOffers.map((r) => {
            const ev = typeof r.eventId === 'object' ? r.eventId : null;
            return (
              <div
                key={r._id}
                className="rounded-xl border-2 border-burgundy-300 bg-burgundy-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge status="offered">Action Required — Seat Offered</Badge>
                    <span className="text-xs font-semibold text-burgundy-800 inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {formatCountdown(r.waitlistEntry?.offerExpiresAt)}
                    </span>
                  </div>
                  <div className="font-display font-bold text-navy-900">{ev?.title || 'Event'}</div>
                  <p className="text-xs text-slate-700">
                    A seat opened up from the smart waitlist! Confirm now to receive your QR pass before the deadline expires.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={() => void respondOffer(r.waitlistEntry!._id, 'decline')}>
                    Decline
                  </Button>
                  <Button variant="success" size="sm" onClick={() => void respondOffer(r.waitlistEntry!._id, 'accept')}>
                    Accept Seat
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Confirmed Events" value={confirmed} icon={<Ticket className="h-4 w-4" />} accent="teal" />
        <StatCard
          label="Waitlisted"
          value={regs.filter((r) => r.status === 'waitlisted').length}
          hint={activeOffers.length ? `${activeOffers.length} active offer(s)` : 'Queue tracked live'}
          icon={<Clock className="h-4 w-4" />}
          accent="amber"
        />
        <StatCard label="Attended" value={attended} icon={<Award className="h-4 w-4" />} accent="navy" />
        <StatCard label="Unread Updates" value={unread} icon={<Bell className="h-4 w-4" />} accent="burgundy" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-navy-900">Recent Registrations</h2>
            <Link to="/student/registrations" className="text-xs font-semibold text-burgundy-700 hover:underline">
              View all
            </Link>
          </div>
          {regs.length === 0 ? (
            <EmptyState
              title="No registrations yet"
              description="Discover upcoming campus events and register individually or with a team."
              action={<Link to="/events"><Button size="sm">Explore Events</Button></Link>}
            />
          ) : (
            <div className="space-y-3">
              {regs.slice(0, 4).map((r) => {
                const ev = typeof r.eventId === 'object' ? r.eventId : null;
                return (
                  <Card key={r._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-navy-900 text-sm">{ev?.title || 'Event'}</span>
                        <Badge status={r.status} />
                        {r.isDemoData && <DemoBadge compact />}
                      </div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {r.registrationCode} &bull; {formatDate(ev?.eventDate)} &bull; {ev?.venue}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {(r.status === 'confirmed' || r.status === 'attended') && (
                        <Link to="/student/qr-passes">
                          <Button variant="outline" size="sm">
                            <QrCode className="h-3.5 w-3.5" /> QR Pass
                          </Button>
                        </Link>
                      )}
                      {ev?.resultsPublished && (
                        <Link to={`/events/${ev.slug}/leaderboard`}>
                          <Button variant="ghost" size="sm">Results</Button>
                        </Link>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="font-display font-bold text-navy-900">Upcoming Highlights</h2>
          <div className="space-y-3">
            {events.map((ev) => (
              <Link key={ev._id} to={`/events/${ev.slug}`} className="block">
                <Card className="p-4 hover:shadow-elevated transition">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge status={ev.status} />
                    <span className="text-[11px] text-slate-500 inline-flex items-center gap-1 tabular-nums">
                      <Users className="h-3 w-3" /> {ev.reservedSeats}/{ev.maxCapacity}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-navy-900">{ev.title}</div>
                  <div className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> {formatDate(ev.eventDate)}
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
