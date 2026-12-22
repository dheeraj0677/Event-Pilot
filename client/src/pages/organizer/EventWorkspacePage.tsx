import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  Plus,
  Trash2,
  Trophy,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, downloadProtectedCsv, getApiErrorMessage } from '../../lib/api';
import { formatCountdown, formatDate, formatDateTime } from '../../lib/format';
import {
  AttendanceRecord,
  EvaluationCriterion,
  EventItem,
  JudgeAssignment,
  LeaderboardResponse,
  Registration,
  User,
  VolunteerAssignment,
  WaitlistEntry,
} from '../../types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FormField,
  inputCls,
  Modal,
  PageHeader,
  PageSkeleton,
  StatCard,
} from '../../components/ui';
import { CapacityBarChart, DistributionDoughnutChart } from '../../components/charts/Charts';
import { DemoBadge } from '../../components/common/Shared';

const TABS = [
  'Overview',
  'Registrations',
  'Waitlist',
  'Volunteers',
  'Judges',
  'Criteria',
  'Attendance',
  'Results',
  'Analytics',
] as const;
type TabKey = (typeof TABS)[number];

export function EventWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<TabKey>('Overview');
  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Tab data
  const [regs, setRegs] = useState<Registration[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [volunteers, setVolunteers] = useState<VolunteerAssignment[]>([]);
  const [volDir, setVolDir] = useState<Array<{ user: User }>>([]);
  const [judges, setJudges] = useState<JudgeAssignment[]>([]);
  const [judgeDir, setJudgeDir] = useState<Array<{ user: User }>>([]);
  const [criteria, setCriteria] = useState<EvaluationCriterion[]>([]);
  const [tieBreakerIds, setTieBreakerIds] = useState<string[]>([]);
  const [attendance, setAttendance] = useState<{ records: AttendanceRecord[]; summary: { totalEligible: number; attended: number; pendingCheckIn: number; attendanceRate: number } } | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null);
  const [analytics, setAnalytics] = useState<{
    kpis: Record<string, number>;
    registrationsByStatus: Array<{ status: string; count: number }>;
    evaluationSummary: { submittedCount: number; avgScore: number; maxScore: number; minScore: number };
  } | null>(null);

  // Forms / modals
  const [volForm, setVolForm] = useState({ userId: '', roleTitle: 'QR Check-In Desk', dutyStation: 'Main Entrance', shiftStart: '08:30', shiftEnd: '13:00', canScanQR: true });
  const [judgeUserId, setJudgeUserId] = useState('');
  const [reasonModal, setReasonModal] = useState<{ title: string; action: (reason: string) => Promise<void> } | null>(null);
  const [reasonText, setReasonText] = useState('');
  const [busy, setBusy] = useState(false);

  const loadCore = async () => {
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

  const loadTabData = async (activeTab: TabKey, eventId: string) => {
    try {
      if (activeTab === 'Registrations') {
        const res = await api.get(`/events/${eventId}/registrations?limit=100`);
        setRegs(res.data.data || []);
      } else if (activeTab === 'Waitlist') {
        const res = await api.get(`/events/${eventId}/waitlist`);
        setWaitlist(res.data.data || []);
      } else if (activeTab === 'Volunteers') {
        const [vRes, dRes] = await Promise.all([
          api.get(`/events/${eventId}/volunteers`),
          api.get('/volunteers/directory'),
        ]);
        setVolunteers(vRes.data.data || []);
        const dir = dRes.data.data || [];
        setVolDir(dir);
        if (dir[0]?.user?._id && !volForm.userId) setVolForm((f) => ({ ...f, userId: dir[0].user._id }));
      } else if (activeTab === 'Judges') {
        const [jRes, dRes] = await Promise.all([
          api.get(`/events/${eventId}/judges`),
          api.get('/judges/directory'),
        ]);
        setJudges(jRes.data.data || []);
        const dir = dRes.data.data || [];
        setJudgeDir(dir);
        if (dir[0]?.user?._id && !judgeUserId) setJudgeUserId(dir[0].user._id);
      } else if (activeTab === 'Criteria') {
        const res = await api.get(`/events/${eventId}/criteria`);
        setCriteria(res.data.data.criteria || []);
        setTieBreakerIds((res.data.data.tieBreakerCriterionIds || []).map(String));
      } else if (activeTab === 'Attendance') {
        const res = await api.get(`/events/${eventId}/attendance`);
        setAttendance(res.data.data);
      } else if (activeTab === 'Results') {
        const [lRes, cRes] = await Promise.all([
          api.get(`/events/${eventId}/leaderboard`),
          api.get(`/events/${eventId}/criteria`),
        ]);
        setLeaderboard(lRes.data.data);
        setCriteria(cRes.data.data.criteria || []);
        setTieBreakerIds((cRes.data.data.tieBreakerCriterionIds || []).map(String));
      } else if (activeTab === 'Analytics') {
        const res = await api.get(`/events/${eventId}/analytics`);
        setAnalytics(res.data.data);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    void loadCore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (event?._id) void loadTabData(tab, event._id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, event?._id]);

  const changeStatus = async (target: string, reason?: string) => {
    if (!event) return;
    setBusy(true);
    try {
      const res = await api.patch(`/events/${event._id}/status`, { status: target, reason });
      setEvent({ ...event, ...res.data.data });
      toast.success(`Event status updated to "${target.replace('_', ' ')}".`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <PageSkeleton />;
  if (error || !event) return <ErrorState message={error} onRetry={loadCore} />;

  const saveCriteria = async () => {
    setBusy(true);
    try {
      await api.put(`/events/${event._id}/criteria`, {
        criteria: criteria.map((c, idx) => ({
          name: c.name,
          description: c.description || '',
          maxMarks: Number(c.maxMarks),
          weight: Number(c.weight || 1),
          displayOrder: idx,
        })),
      });
      toast.success('Evaluation criteria saved!');
      await loadTabData('Criteria', event._id);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const saveTieBreaker = async () => {
    setBusy(true);
    try {
      await api.put(`/events/${event._id}/tie-breaker`, { tieBreakerCriterionIds: tieBreakerIds });
      toast.success('Tie-breaker order updated!');
      await loadTabData(tab, event._id);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const publishResults = async (acknowledgeJointRanks: boolean) => {
    setBusy(true);
    try {
      const res = await api.post(`/events/${event._id}/results/publish`, { acknowledgeJointRanks });
      setLeaderboard(res.data.data);
      setEvent({ ...event, resultsPublished: true });
      toast.success('Official results published & participants notified!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const runReasonAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reasonModal || reasonText.trim().length < 3) return;
    setBusy(true);
    try {
      await reasonModal.action(reasonText.trim());
      setReasonModal(null);
      setReasonText('');
      await loadCore();
      await loadTabData(tab, event._id);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/organizer/events" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to My Events
      </Link>

      <PageHeader
        title={event.title}
        subtitle={`${formatDate(event.eventDate)} • ${event.startTime}–${event.endTime} • ${event.venue}`}
        badge={
          <div className="flex items-center gap-2">
            <Badge status={event.status} />
            {event.isDemoData && <DemoBadge compact />}
          </div>
        }
        actions={
          <div className="flex gap-2">
            <Link to={`/events/${event.slug}`}>
              <Button size="sm" variant="outline">Public Page</Button>
            </Link>
            <Link to={`/organizer/events/${event._id}/edit`}>
              <Button size="sm" variant="outline">Edit Details</Button>
            </Link>
          </div>
        }
      />

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 pb-px">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition ${
              tab === t
                ? 'border-burgundy-700 text-navy-900'
                : 'border-transparent text-slate-500 hover:text-navy-900'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* TAB: Overview & Lifecycle */}
      {tab === 'Overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Confirmed" value={`${event.confirmedSeats} / ${event.maxCapacity}`} hint={event.capacityUnit} accent="teal" />
            <StatCard label="Waitlist Holds" value={event.heldSeats} hint="Active expiring offers" accent="amber" />
            <StatCard label="Available Seats" value={event.availableSeats} accent="navy" />
            <StatCard label="Results" value={event.resultsPublished ? 'Published' : 'Unpublished'} accent="burgundy" />
          </div>

          <Card className="p-6 space-y-4">
            <h3 className="font-display font-bold text-navy-900">Lifecycle Controls</h3>
            <p className="text-xs text-slate-500">Transitions are validated server-side against allowed event states.</p>
            <div className="flex flex-wrap gap-2.5">
              {event.status === 'draft' && (
                <>
                  <Button size="sm" loading={busy} onClick={() => void changeStatus('published')}>Publish Event</Button>
                  <Button size="sm" variant="success" loading={busy} onClick={() => void changeStatus('registration_open')}>Open Registration</Button>
                </>
              )}
              {event.status === 'published' && (
                <Button size="sm" variant="success" loading={busy} onClick={() => void changeStatus('registration_open')}>Open Registration</Button>
              )}
              {['registration_open', 'full'].includes(event.status) && (
                <Button size="sm" loading={busy} onClick={() => void changeStatus('completed')}>Mark Completed</Button>
              )}
              {!['cancelled', 'completed'].includes(event.status) && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() =>
                    setReasonModal({
                      title: 'Cancel Event?',
                      action: async (reason) => {
                        await changeStatus('cancelled', reason);
                      },
                    })
                  }
                >
                  Cancel Event
                </Button>
              )}
            </div>
          </Card>

          <Card className="p-6 space-y-3">
            <h3 className="font-display font-bold text-navy-900">Export Event Reports (CSV)</h3>
            <p className="text-xs text-slate-500">Formula-safe RFC-4180 CSV exports generated from live database records.</p>
            <div className="flex flex-wrap gap-2.5">
              <Button size="sm" variant="outline" onClick={() => void downloadProtectedCsv(`/events/${event._id}/export/registrations.csv`, 'registrations.csv')}>
                <Download className="h-3.5 w-3.5" /> Participants CSV
              </Button>
              <Button size="sm" variant="outline" onClick={() => void downloadProtectedCsv(`/events/${event._id}/export/attendance.csv`, 'attendance.csv')}>
                <Download className="h-3.5 w-3.5" /> Attendance CSV
              </Button>
              <Button size="sm" variant="outline" onClick={() => void downloadProtectedCsv(`/events/${event._id}/export/results.csv`, 'results.csv')}>
                <Download className="h-3.5 w-3.5" /> Results CSV
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* TAB: Registrations */}
      {tab === 'Registrations' && (
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.08] flex justify-between items-center">
            <h3 className="font-display font-bold text-navy-900">Registered Roster ({regs.length})</h3>
            <Button size="sm" variant="outline" onClick={() => void downloadProtectedCsv(`/events/${event._id}/export/registrations.csv`, 'registrations.csv')}>
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
          </div>
          {regs.length === 0 ? (
            <div className="p-8"><EmptyState title="No registrations yet" description="Participants will appear here as they register." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-900/80 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-3 px-4 text-left">Code</th>
                    <th className="py-3 px-4 text-left">Participant / Team</th>
                    <th className="py-3 px-4 text-left">Roll / Email</th>
                    <th className="py-3 px-4 text-left">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {regs.map((r) => {
                    const p = typeof r.participantId === 'object' ? r.participantId : null;
                    return (
                      <tr key={r._id}>
                        <td className="py-3 px-4 font-mono text-xs text-slate-700">{r.registrationCode}</td>
                        <td className="py-3 px-4 font-medium text-navy-900">{r.teamId?.name || p?.name}</td>
                        <td className="py-3 px-4 text-xs text-slate-500">{p?.rollNumber || '—'} &bull; {p?.email}</td>
                        <td className="py-3 px-4"><Badge status={r.status} /></td>
                        <td className="py-3 px-4 text-right">
                          {['confirmed', 'waitlisted'].includes(r.status) && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-rose-600"
                              onClick={() =>
                                setReasonModal({
                                  title: `Cancel ${r.registrationCode}?`,
                                  action: async (reason) => {
                                    await api.post(`/registrations/${r._id}/cancel`, { reason });
                                    toast.success('Registration cancelled & waitlist evaluated.');
                                  },
                                })
                              }
                            >
                              Cancel
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* TAB: Waitlist */}
      {tab === 'Waitlist' && (
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.08]">
            <h3 className="font-display font-bold text-navy-900">Smart Waitlist Queue ({waitlist.length})</h3>
            <p className="text-xs text-slate-500">Policy: <strong>{event.waitlistPolicy}</strong> &bull; Offer window: <strong>{event.waitlistOfferHours}h</strong></p>
          </div>
          {waitlist.length === 0 ? (
            <div className="p-8"><EmptyState title="Waitlist is empty" description="Entries appear automatically once event capacity is full." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-900/80 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-3 px-4 text-left">Ticket</th>
                    <th className="py-3 px-4 text-left">Participant / Team</th>
                    <th className="py-3 px-4 text-left">Status</th>
                    <th className="py-3 px-4 text-left">Offer Window</th>
                    <th className="py-3 px-4 text-right">Override Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {waitlist.map((w) => {
                    const p = typeof w.participantId === 'object' ? w.participantId : null;
                    return (
                      <tr key={w._id}>
                        <td className="py-3 px-4 font-display font-bold text-navy-900 tabular-nums">#{w.position}</td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-navy-900">{w.teamId?.name || p?.name}</div>
                          <div className="text-xs text-slate-500">{p?.email} &bull; {w.seatCount} seat unit(s)</div>
                        </td>
                        <td className="py-3 px-4"><Badge status={w.status} /></td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {w.status === 'offered' ? formatCountdown(w.offerExpiresAt) : w.respondedAt ? formatDateTime(w.respondedAt) : '—'}
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          {['waiting', 'offered'].includes(w.status) && (
                            <>
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() =>
                                  setReasonModal({
                                    title: `Promote Ticket #${w.position}?`,
                                    action: async (reason) => {
                                      await api.post(`/waitlist/${w._id}/promote`, { reason });
                                      toast.success('Entry promoted & QR pass issued!');
                                    },
                                  })
                                }
                              >
                                Promote
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  setReasonModal({
                                    title: `Bypass Ticket #${w.position}?`,
                                    action: async (reason) => {
                                      await api.post(`/waitlist/${w._id}/bypass`, { reason });
                                      toast.success('Entry bypassed & logged.');
                                    },
                                  })
                                }
                              >
                                Bypass
                              </Button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* TAB: Volunteers */}
      {tab === 'Volunteers' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-5 space-y-3 h-fit">
            <h3 className="font-display font-bold text-navy-900">Assign Volunteer</h3>
            <FormField label="Volunteer">
              <select value={volForm.userId} onChange={(e) => setVolForm({ ...volForm, userId: e.target.value })} className={inputCls}>
                {volDir.map((d) => (
                  <option key={d.user._id} value={d.user._id}>{d.user.name} ({d.user.email})</option>
                ))}
              </select>
            </FormField>
            <FormField label="Responsibility / Role">
              <input value={volForm.roleTitle} onChange={(e) => setVolForm({ ...volForm, roleTitle: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Duty Station">
              <input value={volForm.dutyStation} onChange={(e) => setVolForm({ ...volForm, dutyStation: e.target.value })} className={inputCls} />
            </FormField>
            <div className="grid grid-cols-2 gap-2">
              <FormField label="Shift Start"><input value={volForm.shiftStart} onChange={(e) => setVolForm({ ...volForm, shiftStart: e.target.value })} className={inputCls} /></FormField>
              <FormField label="Shift End"><input value={volForm.shiftEnd} onChange={(e) => setVolForm({ ...volForm, shiftEnd: e.target.value })} className={inputCls} /></FormField>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={volForm.canScanQR} onChange={(e) => setVolForm({ ...volForm, canScanQR: e.target.checked })} />
              Allow QR Check-In Scanner
            </label>
            <Button
              className="w-full"
              loading={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api.post(`/events/${event._id}/volunteers`, volForm);
                  toast.success('Volunteer assigned!');
                  await loadTabData('Volunteers', event._id);
                } catch (err) {
                  toast.error(getApiErrorMessage(err));
                } finally {
                  setBusy(false);
                }
              }}
            >
              Assign Volunteer
            </Button>
          </Card>

          <Card className="lg:col-span-2 overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08] font-display font-bold text-navy-900">
              Assigned Volunteers ({volunteers.length})
            </div>
            <div className="divide-y divide-white/[0.07]">
              {volunteers.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">No volunteers assigned yet.</div>
              ) : (
                volunteers.map((v) => (
                  <div key={v._id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold text-sm text-navy-900">{v.userId?.name}</div>
                      <div className="text-xs text-slate-500">{v.roleTitle} &bull; {v.dutyStation} &bull; {v.shiftStart}–{v.shiftEnd}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {v.canScanQR && <Badge status="confirmed">QR Enabled</Badge>}
                      <Badge status={v.taskStatus} />
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-rose-600"
                        onClick={async () => {
                          await api.delete(`/volunteers/${v._id}`);
                          toast.success('Volunteer removed.');
                          await loadTabData('Volunteers', event._id);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}

      {/* TAB: Judges */}
      {tab === 'Judges' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-5 space-y-3 h-fit">
            <h3 className="font-display font-bold text-navy-900">Assign Judge</h3>
            <FormField label="Judge Account">
              <select value={judgeUserId} onChange={(e) => setJudgeUserId(e.target.value)} className={inputCls}>
                {judgeDir.map((d) => (
                  <option key={d.user._id} value={d.user._id}>{d.user.name} ({d.user.email})</option>
                ))}
              </select>
            </FormField>
            <Button
              className="w-full"
              loading={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api.post(`/events/${event._id}/judges`, { userId: judgeUserId });
                  toast.success('Judge assigned!');
                  await loadTabData('Judges', event._id);
                } catch (err) {
                  toast.error(getApiErrorMessage(err));
                } finally {
                  setBusy(false);
                }
              }}
            >
              Assign to Panel
            </Button>
          </Card>

          <Card className="lg:col-span-2 overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08] font-display font-bold text-navy-900">
              Judging Panel ({judges.length})
            </div>
            <div className="divide-y divide-white/[0.07]">
              {judges.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">No judges assigned yet.</div>
              ) : (
                judges.map((j) => (
                  <div key={j._id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold text-sm text-navy-900">{j.userId?.name}</div>
                      <div className="text-xs text-slate-500">{j.userId?.email} &bull; Submitted: {j.submittedEvaluationsCount || 0}</div>
                    </div>
                    <Badge status={j.status} />
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}

      {/* TAB: Criteria */}
      {tab === 'Criteria' && (
        <Card className="p-6 space-y-5">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-display font-bold text-navy-900">Evaluation Rubric Criteria</h3>
              <p className="text-xs text-slate-500">Total max marks: <strong>{criteria.reduce((s, c) => s + Number(c.maxMarks || 0), 0)}</strong></p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCriteria([...criteria, { name: '', description: '', maxMarks: 20, weight: 1 }])}
            >
              <Plus className="h-3.5 w-3.5" /> Add Criterion
            </Button>
          </div>
          <div className="space-y-3">
            {criteria.map((c, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3 rounded-xl bg-slate-900/60 border border-slate-700/70">
                <input
                  value={c.name}
                  onChange={(e) => {
                    const copy = [...criteria];
                    copy[idx] = { ...copy[idx], name: e.target.value };
                    setCriteria(copy);
                  }}
                  placeholder="Criterion name"
                  className={`${inputCls} sm:col-span-4`}
                />
                <input
                  value={c.description || ''}
                  onChange={(e) => {
                    const copy = [...criteria];
                    copy[idx] = { ...copy[idx], description: e.target.value };
                    setCriteria(copy);
                  }}
                  placeholder="Short description"
                  className={`${inputCls} sm:col-span-5`}
                />
                <input
                  type="number"
                  min={1}
                  value={c.maxMarks}
                  onChange={(e) => {
                    const copy = [...criteria];
                    copy[idx] = { ...copy[idx], maxMarks: Number(e.target.value) };
                    setCriteria(copy);
                  }}
                  className={`${inputCls} sm:col-span-2 tabular-nums`}
                />
                <button
                  type="button"
                  onClick={() => setCriteria(criteria.filter((_, i) => i !== idx))}
                  className="text-rose-600 p-2 hover:bg-rose-50 rounded-lg justify-self-end"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <Button loading={busy} onClick={() => void saveCriteria()}>Save Criteria</Button>
          </div>
        </Card>
      )}

      {/* TAB: Attendance */}
      {tab === 'Attendance' && attendance && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <StatCard label="Eligible" value={attendance.summary.totalEligible} accent="navy" />
            <StatCard label="Checked In" value={attendance.summary.attended} accent="teal" />
            <StatCard label="Pending" value={attendance.summary.pendingCheckIn} accent="amber" />
            <StatCard label="Attendance Rate" value={`${attendance.summary.attendanceRate}%`} accent="burgundy" />
          </div>
          <Card className="overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08] flex justify-between items-center">
              <h3 className="font-display font-bold text-navy-900">Attendance Log</h3>
              <Button size="sm" variant="outline" onClick={() => void downloadProtectedCsv(`/events/${event._id}/export/attendance.csv`, 'attendance.csv')}>
                <Download className="h-3.5 w-3.5" /> Export CSV
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-900/80 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-3 px-4 text-left">Participant</th>
                    <th className="py-3 px-4 text-left">Code</th>
                    <th className="py-3 px-4 text-left">Method</th>
                    <th className="py-3 px-4 text-left">Verified By</th>
                    <th className="py-3 px-4 text-left">Status</th>
                    <th className="py-3 px-4 text-right">Correction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {attendance.records.map((rec) => {
                    const p = typeof rec.registrationId?.participantId === 'object' ? rec.registrationId.participantId : null;
                    return (
                      <tr key={rec._id}>
                        <td className="py-3 px-4 font-medium text-navy-900">{p?.name}</td>
                        <td className="py-3 px-4 font-mono text-xs">{rec.registrationId?.registrationCode}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{rec.method.replace('_', ' ')}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{rec.checkedInBy?.name}</td>
                        <td className="py-3 px-4"><Badge status={rec.status} /></td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setReasonModal({
                                title: rec.status === 'revoked' ? 'Restore Attendance?' : 'Revoke Attendance Record?',
                                action: async (reason) => {
                                  await api.patch(`/attendance/${rec._id}/correct`, {
                                    status: rec.status === 'revoked' ? 'corrected' : 'revoked',
                                    reason,
                                  });
                                  toast.success('Attendance corrected & audited.');
                                },
                              })
                            }
                          >
                            {rec.status === 'revoked' ? 'Restore' : 'Revoke'}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB: Results & Tie-Breaker */}
      {tab === 'Results' && leaderboard && (
        <div className="space-y-5">
          <Card className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-display font-bold text-navy-900">Leaderboard &amp; Publication</h3>
                <Badge status={leaderboard.event.resultsPublished ? 'completed' : 'draft'}>
                  {leaderboard.event.resultsPublished ? 'Published' : 'Unpublished'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                Select ordered tie-breaker criterion before publishing so ties are handled transparently.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {criteria.filter((c) => c._id).length > 0 && (
                <select
                  value={tieBreakerIds[0] || ''}
                  onChange={(e) => setTieBreakerIds(e.target.value ? [e.target.value] : [])}
                  className={`${inputCls} w-auto text-xs`}
                >
                  <option value="">No Tie-Breaker</option>
                  {criteria.map((c) => (
                    <option key={String(c._id)} value={String(c._id)}>Tie-break: {c.name}</option>
                  ))}
                </select>
              )}
              <Button size="sm" variant="outline" loading={busy} onClick={() => void saveTieBreaker()}>
                Save Rule
              </Button>
              <Button size="sm" variant="secondary" loading={busy} onClick={() => void publishResults(false)}>
                <Trophy className="h-3.5 w-3.5" /> Publish Results
              </Button>
              {leaderboard.hasUnresolvedTies && (
                <Button size="sm" variant="outline" loading={busy} onClick={() => void publishResults(true)}>
                  Publish w/ Joint Ranks
                </Button>
              )}
            </div>
          </Card>

          {leaderboard.hasUnresolvedTies && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 p-4 flex items-center gap-3 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              Unresolved tie(s) detected ({leaderboard.unresolvedTieCount} entries). Configure a tie-breaker or publish with joint ranks.
            </div>
          )}

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-900/80 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-3 px-4 text-left">Rank</th>
                    <th className="py-3 px-4 text-left">Participant / Team</th>
                    <th className="py-3 px-4 text-right">Avg Total /{leaderboard.maxPossibleScore}</th>
                    <th className="py-3 px-4 text-left">Tie Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {leaderboard.entries.map((e) => (
                    <tr key={e.registrationId}>
                      <td className="py-3 px-4 font-display font-bold text-navy-900 tabular-nums">#{e.rank}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-navy-900">{e.displayName}</div>
                        <div className="text-xs text-slate-500 font-mono">{e.registrationCode}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums">{e.averageTotal.toFixed(2)}</td>
                      <td className="py-3 px-4 text-xs">
                        {e.isTied ? <Badge status="full">Tied</Badge> : e.resolvedByTieBreaker ? <span className="text-teal-700 font-medium">{e.tieBreakerNote}</span> : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB: Analytics */}
      {tab === 'Analytics' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <StatCard label="Total Regs" value={analytics.kpis.totalRegistrations} accent="navy" />
            <StatCard label="Attendance Rate" value={`${analytics.kpis.attendanceRate}%`} accent="teal" />
            <StatCard label="Utilization" value={`${analytics.kpis.capacityUtilization}%`} accent="burgundy" />
            <StatCard label="Avg Score" value={analytics.evaluationSummary.avgScore} hint={`${analytics.evaluationSummary.submittedCount} submitted`} accent="amber" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-5">
              <h3 className="font-display font-bold text-navy-900 mb-3">Registrations by Status</h3>
              <DistributionDoughnutChart
                labels={analytics.registrationsByStatus.map((x) => x.status)}
                values={analytics.registrationsByStatus.map((x) => x.count)}
              />
            </Card>
            <Card className="p-5">
              <h3 className="font-display font-bold text-navy-900 mb-3">Score Range Summary</h3>
              <CapacityBarChart
                labels={['Min', 'Average', 'Max']}
                values={[
                  analytics.evaluationSummary.minScore,
                  analytics.evaluationSummary.avgScore,
                  analytics.evaluationSummary.maxScore,
                ]}
                label="Score"
              />
            </Card>
          </div>
        </div>
      )}

      {/* Audited Reason Modal */}
      <Modal open={Boolean(reasonModal)} onClose={() => setReasonModal(null)} title={reasonModal?.title || 'Confirm Action'}>
        <form onSubmit={runReasonAction} className="space-y-4">
          <FormField label="Audit Reason (Required)" required>
            <textarea
              required
              rows={3}
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder="Document why this override or status change is being performed..."
              className={inputCls}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReasonModal(null)}>Cancel</Button>
            <Button type="submit" loading={busy}>Confirm &amp; Log</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
