import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Clock, Copy, QrCode, Users, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatCountdown, formatDate, formatDateTime } from '../../lib/format';
import { QRPassItem, Registration, Team } from '../../types';
import { Badge, Button, Card, EmptyState, ErrorState, FormField, inputCls, PageHeader, PageSkeleton } from '../../components/ui';
import { ConfirmDialog, DemoBadge } from '../../components/common/Shared';

export function MyRegistrationsPage() {
  const [regs, setRegs] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState<Registration | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/registrations/mine');
      setRegs(res.data.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setBusy(true);
    try {
      await api.post(`/registrations/${cancelTarget._id}/cancel`, { reason: 'Cancelled by participant from dashboard' });
      toast.success('Registration cancelled. If a waitlist existed, the next eligible participant was notified.');
      setCancelTarget(null);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const respondOffer = async (entryId: string, action: 'accept' | 'decline') => {
    setBusy(true);
    try {
      await api.post(`/waitlist/${entryId}/${action}`);
      toast.success(action === 'accept' ? 'Seat accepted & confirmed! QR pass generated.' : 'Offer declined.');
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Registrations"
        subtitle="View confirmed tickets, active waitlist positions, promotion offers, and certificates."
      />
      {regs.length === 0 ? (
        <EmptyState
          title="No registrations found"
          description="Browse upcoming campus events and reserve your seat."
          action={<Link to="/events"><Button size="sm">Browse Events</Button></Link>}
        />
      ) : (
        <div className="space-y-4">
          {regs.map((r) => {
            const ev = typeof r.eventId === 'object' ? r.eventId : null;
            const wl = r.waitlistEntry;
            return (
              <Card key={r._id} className="p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link to={`/events/${ev?.slug || ''}`} className="font-display font-bold text-navy-900 hover:underline">
                        {ev?.title || 'Event'}
                      </Link>
                      <Badge status={r.status} />
                      {r.teamId && <Badge>Team: {r.teamId.name}</Badge>}
                      {r.isDemoData && <DemoBadge compact />}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      Code: <strong className="font-mono text-slate-700">{r.registrationCode}</strong> &bull; {formatDate(ev?.eventDate)} &bull; {ev?.venue}
                    </div>
                    {wl && wl.status === 'waiting' && (
                      <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1 inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        Waitlist Queue Position <strong>#{wl.queueRank ?? wl.position}</strong> (Ticket #{wl.position})
                      </div>
                    )}
                    {wl && wl.status === 'offered' && (
                      <div className="text-xs text-burgundy-800 bg-burgundy-50 border border-burgundy-200 rounded-md px-3 py-1.5 inline-flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5" />
                        <span>
                          <strong>Seat Offered!</strong> Respond before {formatDateTime(wl.offerExpiresAt)} ({formatCountdown(wl.offerExpiresAt)})
                        </span>
                      </div>
                    )}
                    {r.status === 'cancelled' && r.cancelReason && (
                      <div className="text-xs text-rose-700">Reason: {r.cancelReason}</div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {wl?.status === 'offered' && (
                      <>
                        <Button size="sm" variant="success" loading={busy} onClick={() => void respondOffer(wl._id, 'accept')}>
                          Accept Seat
                        </Button>
                        <Button size="sm" variant="outline" loading={busy} onClick={() => void respondOffer(wl._id, 'decline')}>
                          Decline
                        </Button>
                      </>
                    )}
                    {(r.status === 'confirmed' || r.status === 'attended') && (
                      <Link to="/student/qr-passes">
                        <Button size="sm" variant="outline">
                          <QrCode className="h-3.5 w-3.5" /> QR Pass
                        </Button>
                      </Link>
                    )}
                    {r.certificateCode && ev?.resultsPublished && (
                      <Link to={`/student/certificates/${r._id}`}>
                        <Button size="sm" variant="secondary">
                          <Award className="h-3.5 w-3.5" /> Certificate
                        </Button>
                      </Link>
                    )}
                    {['confirmed', 'waitlisted'].includes(r.status) && ev?.status !== 'completed' && (
                      <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setCancelTarget(r)}>
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        loading={busy}
        title="Cancel Registration?"
        message="Your seat will be released immediately and your QR pass revoked. If a waitlist is active, the next eligible participant will receive an automatic offer."
        confirmLabel="Cancel Registration"
      />
    </div>
  );
}

export function MyQRPassesPage() {
  const [passes, setPasses] = useState<QRPassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/qr-passes/mine')
      .then((res) => setPasses(res.data.data || []))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My QR Check-In Passes"
        subtitle="Present your unique opaque QR pass at the event check-in desk. No personal data is embedded inside the QR code."
      />
      {passes.length === 0 ? (
        <EmptyState
          icon={<QrCode className="h-5 w-5" />}
          title="No QR passes yet"
          description="Confirmed registrations automatically generate an encrypted QR pass here."
          action={<Link to="/events"><Button size="sm">Find Events</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {passes.map((pass) => (
            <Card key={pass._id} className="overflow-hidden flex flex-col">
              <div className="bg-navy-900 text-white p-4 flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-burgundy-300 font-semibold">EventPilot Entry Pass</div>
                  <div className="font-display font-bold text-base mt-0.5">{pass.event?.title}</div>
                  <div className="text-xs text-slate-300 mt-0.5">{formatDate(pass.event?.eventDate)} &bull; {pass.event?.startTime}</div>
                </div>
                {pass.isDemoData && <DemoBadge compact />}
              </div>
              <div className="p-6 flex flex-col items-center text-center gap-3 flex-1">
                {pass.isActive && pass.qrImageDataUrl ? (
                  <div className="p-3 rounded-xl border border-slate-200 bg-white shadow-sm">
                    <img src={pass.qrImageDataUrl} alt={`QR Pass for ${pass.event?.title}`} className="w-48 h-48" />
                  </div>
                ) : (
                  <div className="w-48 h-48 rounded-xl border border-dashed border-rose-300 bg-rose-50 flex flex-col items-center justify-center p-4 text-rose-700 text-xs">
                    <XCircle className="h-8 w-8 mb-2" />
                    Pass Revoked
                    {pass.revokeReason && <span className="mt-1 text-[11px]">{pass.revokeReason}</span>}
                  </div>
                )}
                <div className="space-y-1">
                  <div className="font-mono text-sm font-bold text-navy-900">{pass.registration?.registrationCode}</div>
                  {pass.registration?.teamId && (
                    <div className="text-xs font-medium text-burgundy-700">Team: {pass.registration.teamId.name}</div>
                  )}
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <Badge status={pass.registration?.status || 'confirmed'} />
                    {pass.isActive ? <Badge status="active">Valid</Badge> : <Badge status="revoked">Revoked</Badge>}
                  </div>
                </div>
                {pass.isActive && pass.qrToken && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      void navigator.clipboard.writeText(pass.qrToken!);
                      toast.success('Opaque pass token copied for desk fallback.');
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy Token (Fallback)
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/teams/mine');
      setTeams(res.data.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const joinTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setBusy(true);
    try {
      await api.post('/teams/join', { inviteCode: inviteCode.trim().toUpperCase() });
      toast.success('Joined team successfully!');
      setInviteCode('');
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader title="Team Management" subtitle="Join a forming team via invite code or inspect your active team rosters." />

      <Card className="p-5">
        <form onSubmit={joinTeam} className="flex flex-col sm:flex-row gap-3 items-end">
          <div className="flex-1 w-full">
            <FormField label="Join Team by Invite Code" hint="Try demo invite code: HACK2027 (HackSprint 2027)">
              <input
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="HACK2027"
                className={`${inputCls} font-mono uppercase`}
              />
            </FormField>
          </div>
          <Button type="submit" loading={busy}>Join Team</Button>
        </form>
      </Card>

      {teams.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No teams yet"
          description="Join using an invite code above or create a new team from any team-based event page."
          action={<Link to="/events?participationType=team"><Button size="sm">Browse Team Events</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {teams.map((t) => (
            <Card key={t._id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-navy-900">{t.name}</h3>
                  <Link to={`/events/${t.eventId?.slug || ''}`} className="text-xs text-burgundy-700 hover:underline">
                    {t.eventId?.title}
                  </Link>
                </div>
                <Badge status={t.status === 'registered' ? 'confirmed' : 'pending'}>{t.status}</Badge>
              </div>
              <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs">
                <span>Invite Code: <strong className="font-mono text-navy-900">{t.inviteCode}</strong></span>
                <button
                  onClick={() => {
                    void navigator.clipboard.writeText(t.inviteCode);
                    toast.success('Invite code copied!');
                  }}
                  className="text-navy-700 hover:underline font-medium inline-flex items-center gap-1"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Members ({t.members?.length || 0}/{t.maxSize})
                </div>
                <div className="space-y-1.5">
                  {t.members?.map((m) => (
                    <div key={m._id} className="flex items-center justify-between text-xs py-1 border-b border-white/[0.08] last:border-0">
                      <span className="font-medium text-slate-800">{m.userId?.name}</span>
                      <span className="text-slate-500">{m.memberRole === 'leader' ? 'Leader' : m.userId?.rollNumber || 'Member'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
