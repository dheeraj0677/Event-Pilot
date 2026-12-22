import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldAlert,
  Trophy,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDate, formatDateTime, getBannerClass } from '../../lib/format';
import { Category, EventItem, Team } from '../../types';
import { Badge, Button, Card, ErrorState, FormField, inputCls, Modal, PageSkeleton } from '../../components/ui';
import { DemoBadge } from '../../components/common/Shared';

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Team modal state
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [myTeams, setMyTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [newTeamName, setNewTeamName] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  const loadEvent = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/events/${id}`);
      setEvent(res.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEvent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadMyTeams = async () => {
    if (user?.role !== 'student') return;
    try {
      const res = await api.get('/teams/mine');
      const all = (res.data.data || []) as Team[];
      const relevant = all.filter((t) => String(t.eventId?._id || t.eventId) === String(event?._id));
      setMyTeams(relevant);
      if (relevant.length && !selectedTeamId) setSelectedTeamId(relevant[0]._id);
    } catch {
      // ignore
    }
  };

  const handleIndividualRegister = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post(`/events/${event!._id}/registrations`, {});
      toast.success(res.data?.data?.message || 'Registration submitted!');
      await loadEvent();
      navigate('/student/registrations');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateTeam = async () => {
    if (!newTeamName.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.post(`/events/${event!._id}/teams`, { name: newTeamName.trim() });
      toast.success(`Team created! Invite code: ${res.data.data.team.inviteCode}`);
      setNewTeamName('');
      await loadMyTeams();
      setSelectedTeamId(res.data.data.team._id);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinTeam = async () => {
    if (!inviteCode.trim()) return;
    setSubmitting(true);
    try {
      await api.post('/teams/join', { inviteCode: inviteCode.trim().toUpperCase() });
      toast.success('Joined team successfully!');
      setInviteCode('');
      await loadMyTeams();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitTeamReg = async () => {
    if (!selectedTeamId) return toast.error('Select a team first.');
    setSubmitting(true);
    try {
      const res = await api.post(`/events/${event!._id}/registrations`, { teamId: selectedTeamId });
      toast.success(res.data?.data?.message || 'Team registration submitted!');
      setTeamModalOpen(false);
      await loadEvent();
      navigate('/student/registrations');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <PageSkeleton />
      </div>
    );
  }
  if (error || !event) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <ErrorState message={error || 'Event not found'} onRetry={loadEvent} />
      </div>
    );
  }

  const cat = typeof event.categoryId === 'object' ? (event.categoryId as Category) : null;
  const org = typeof event.organizerId === 'object' ? event.organizerId : null;
  const util = event.maxCapacity > 0 ? Math.min(100, Math.round((event.reservedSeats / event.maxCapacity) * 100)) : 0;
  const canRegister = ['registration_open', 'full'].includes(event.status);
  const isWaitlist = event.status === 'full' || event.availableSeats <= 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to="/events" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900 mb-5">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Events
      </Link>

      {/* Banner */}
      <div className={`rounded-2xl overflow-hidden text-white relative p-8 sm:p-10 shadow-elevated ${getBannerClass(cat?.colorToken)}`}>
        {event.posterEndpoint && (
          <>
            <img src={event.posterEndpoint} alt={event.title} className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-900/60 to-navy-900/30" />
          </>
        )}
        <div className="relative flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur">
              {cat?.name || 'Campus Event'}
            </span>
            <Badge status={event.status} />
            {event.isDemoData && <DemoBadge />}
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight">{event.title}</h1>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-200">
            <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4" />{formatDate(event.eventDate)}</span>
            <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" />{event.startTime} – {event.endTime}</span>
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" />{event.venue}</span>
          </div>
        </div>
      </div>

      {event.status === 'cancelled' && event.statusReason && (
        <div className="mt-5 rounded-xl bg-rose-500/15 border border-rose-500/35 p-4 flex items-start gap-3 text-sm text-rose-200">
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Event Cancelled</div>
            <div className="text-xs mt-0.5">{event.statusReason}</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* Left Details */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <h2 className="font-display font-bold text-navy-900 text-lg mb-3">About this Event</h2>
            <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{event.description}</p>
          </Card>

          <Card className="p-6 space-y-4">
            <div>
              <h3 className="font-display font-bold text-navy-900 text-sm uppercase tracking-wide mb-2">Eligibility</h3>
              <p className="text-sm text-slate-700">{event.eligibility}</p>
            </div>
            {event.rules && (
              <div className="pt-4 border-t border-white/[0.08]">
                <h3 className="font-display font-bold text-navy-900 text-sm uppercase tracking-wide mb-2">Rules &amp; Guidelines</h3>
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{event.rules}</p>
              </div>
            )}
          </Card>

          {event.resultsPublished && (
            <Card className="p-5 bg-gradient-to-r from-navy-900 to-navy-800 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-amber-400/20 text-amber-300">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display font-bold">Official Results Published</div>
                  <div className="text-xs text-slate-300">View judge-scored rankings, tie-breaker notes, and criterion averages.</div>
                </div>
              </div>
              <Link to={`/events/${event.slug}/leaderboard`}>
                <Button variant="secondary" size="sm">View Leaderboard</Button>
              </Link>
            </Card>
          )}
        </div>

        {/* Right Action Card */}
        <div className="space-y-4">
          <Card className="p-6 space-y-5 sticky top-24">
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-1.5">
                <span>Seat Allocation</span>
                <span className="tabular-nums font-semibold text-navy-900">
                  {event.reservedSeats} / {event.maxCapacity} {event.capacityUnit === 'TEAM' ? 'teams' : 'seats'}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${util >= 100 ? 'bg-amber-400' : 'bg-gradient-to-r from-cyan-400 to-emerald-400'}`}
                  style={{ width: `${util}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-500 mt-1.5 tabular-nums">
                <span>{event.confirmedSeats} confirmed</span>
                <span>{event.heldSeats > 0 ? `${event.heldSeats} offer held` : `${event.availableSeats} open`}</span>
              </div>
              {(event.waitlistedCount || 0) > 0 && (
                <p className="text-[11px] text-amber-700 mt-2 font-medium">
                  {event.waitlistedCount} entry/entries currently on the smart waitlist.
                </p>
              )}
            </div>

            <div className="space-y-2 text-xs text-slate-600 border-t border-white/[0.08] pt-4">
              <div className="flex justify-between">
                <span className="text-slate-500">Format</span>
                <span className="font-semibold text-navy-900 inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {event.participationType === 'team' ? `Team (${event.minTeamSize}–${event.maxTeamSize})` : 'Individual'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Capacity Unit</span>
                <span className="font-semibold text-navy-900">{event.capacityUnit}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Info Fee (No Payment)</span>
                <span className="font-semibold text-navy-900">
                  {event.informationalFee > 0 ? `₹${event.informationalFee}` : 'Free'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Waitlist Window</span>
                <span className="font-semibold text-navy-900">{event.waitlistOfferHours} hours</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Closes</span>
                <span className="font-semibold text-navy-900">{formatDateTime(event.regClosesAt)}</span>
              </div>
              {org && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Organizer</span>
                  <span className="font-semibold text-navy-900 text-right">{org.name}</span>
                </div>
              )}
            </div>

            {canRegister ? (
              user && user.role !== 'student' ? (
                <div className="rounded-xl bg-slate-900/70 border border-slate-700/70 p-3 text-xs text-slate-300 text-center">
                  Registrations are restricted to <strong>Student</strong> accounts. Signed in as <strong>{user.role}</strong>.
                </div>
              ) : event.participationType === 'team' ? (
                <Button
                  className="w-full"
                  variant={isWaitlist ? 'secondary' : 'primary'}
                  onClick={() => {
                    if (!user) {
                      navigate('/login', { state: { from: `/events/${id}` } });
                      return;
                    }
                    void loadMyTeams();
                    setTeamModalOpen(true);
                  }}
                >
                  {isWaitlist ? 'Join Team Waitlist' : 'Register / Manage Team'}
                </Button>
              ) : (
                <Button
                  className="w-full"
                  variant={isWaitlist ? 'secondary' : 'primary'}
                  loading={submitting}
                  onClick={handleIndividualRegister}
                >
                  {isWaitlist ? 'Join Smart Waitlist' : 'Register Now'}
                </Button>
              )
            ) : (
              <div className="rounded-lg bg-slate-100 px-3 py-2.5 text-center text-xs font-medium text-slate-600">
                Registration is currently {event.status.replace('_', ' ')}.
              </div>
            )}

            <div className="text-[11px] text-slate-500 flex items-start gap-1.5 pt-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
              Confirmed registrations immediately receive an encrypted, PII-free QR pass.
            </div>
          </Card>
        </div>
      </div>

      {/* Team Registration Modal */}
      <Modal
        open={teamModalOpen}
        onClose={() => setTeamModalOpen(false)}
        title={`Team Registration — ${event.title}`}
        description={`Team size required: ${event.minTeamSize}–${event.maxTeamSize} members. Capacity unit: ${event.capacityUnit}.`}
      >
        <div className="space-y-5">
          {myTeams.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">Your Team</label>
              {myTeams.map((t) => (
                <label
                  key={t._id}
                  className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer ${
                    selectedTeamId === t._id ? 'border-navy-700 bg-navy-50/40' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="team"
                      checked={selectedTeamId === t._id}
                      onChange={() => setSelectedTeamId(t._id)}
                    />
                    <div>
                      <div className="text-sm font-semibold text-navy-900">{t.name}</div>
                      <div className="text-xs text-slate-500">
                        Code: <code className="font-mono font-bold text-burgundy-700">{t.inviteCode}</code> &bull;{' '}
                        {t.members?.length || 0}/{t.maxSize} members
                      </div>
                    </div>
                  </div>
                  <Badge status={t.status === 'registered' ? 'confirmed' : 'pending'}>{t.status}</Badge>
                </label>
              ))}
              <Button className="w-full mt-2" loading={submitting} onClick={handleSubmitTeamReg}>
                Submit Team Registration
              </Button>
            </div>
          )}

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <FormField label="Create a New Team">
              <div className="flex gap-2">
                <input
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  placeholder="e.g. Byte Builders"
                  className={inputCls}
                />
                <Button variant="outline" loading={submitting} onClick={handleCreateTeam}>
                  Create
                </Button>
              </div>
            </FormField>

            <FormField label="Or Join Existing Team via Invite Code" hint="Try demo code: HACK2027 on HackSprint 2027">
              <div className="flex gap-2">
                <input
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="HACK2027"
                  className={`${inputCls} font-mono uppercase`}
                />
                <Button variant="outline" loading={submitting} onClick={handleJoinTeam}>
                  Join
                </Button>
              </div>
            </FormField>
          </div>
        </div>
      </Modal>
    </div>
  );
}
