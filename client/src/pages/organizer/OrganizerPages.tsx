import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  PlusCircle,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { Category, EventItem } from '../../types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FormField,
  inputCls,
  PageHeader,
  PageSkeleton,
  StatCard,
} from '../../components/ui';
import { CapacityBarChart, TrendLineChart } from '../../components/charts/Charts';
import { ConfirmDialog, DemoBadge } from '../../components/common/Shared';

export function OrganizerDashboard() {
  const [data, setData] = useState<{
    containsDemoData: boolean;
    kpis: Record<string, number>;
    registrationTrends: Array<{ date: string; count: number }>;
    eventWise: Array<{ _id: string; title: string; confirmedSeats: number; maxCapacity: number; status: string; utilization: number; isDemoData?: boolean }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/organizer/analytics');
      setData(res.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organizer Dashboard"
        subtitle="Real-time metrics across your events, registrations, attendance, and evaluations."
        badge={data.containsDemoData ? <DemoBadge /> : undefined}
        actions={
          <Link to="/organizer/events/new">
            <Button size="sm" variant="secondary">
              <PlusCircle className="h-4 w-4" /> Create Event
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="My Events" value={data.kpis.totalEvents} hint={`${data.kpis.upcomingEvents} upcoming`} icon={<Calendar className="h-4 w-4" />} accent="navy" />
        <StatCard label="Confirmed" value={data.kpis.confirmedParticipants} hint={`${data.kpis.waitlistedParticipants} waitlisted`} icon={<Users className="h-4 w-4" />} accent="teal" />
        <StatCard label="Attendance Rate" value={`${data.kpis.attendanceRate}%`} hint={`${data.kpis.attendedParticipants} checked in`} icon={<CheckCircle2 className="h-4 w-4" />} accent="burgundy" />
        <StatCard label="Capacity Utilization" value={`${data.kpis.capacityUtilization}%`} hint={`${data.kpis.evaluationsSubmitted} evals submitted`} icon={<BarChart3 className="h-4 w-4" />} accent="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h3 className="font-display font-bold text-navy-900 mb-3">Registration Trend</h3>
          {data.registrationTrends.length ? (
            <TrendLineChart
              labels={data.registrationTrends.map((t) => t.date.slice(5))}
              values={data.registrationTrends.map((t) => t.count)}
            />
          ) : (
            <p className="text-xs text-slate-500 py-16 text-center">No registration activity yet.</p>
          )}
        </Card>

        <Card className="p-5">
          <h3 className="font-display font-bold text-navy-900 mb-3">Event Capacity vs. Confirmed</h3>
          {data.eventWise.length ? (
            <CapacityBarChart
              labels={data.eventWise.slice(0, 6).map((e) => e.title.slice(0, 14))}
              values={data.eventWise.slice(0, 6).map((e) => e.confirmedSeats)}
              secondaryValues={data.eventWise.slice(0, 6).map((e) => e.maxCapacity)}
            />
          ) : (
            <p className="text-xs text-slate-500 py-16 text-center">Create your first event to see utilization charts.</p>
          )}
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex justify-between items-center">
          <h3 className="font-display font-bold text-navy-900">Quick Access — Your Events</h3>
          <Link to="/organizer/events" className="text-xs font-semibold text-burgundy-700 hover:underline">Manage all</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-900/80 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-3 px-4 text-left">Event</th>
                <th className="py-3 px-4 text-left">Status</th>
                <th className="py-3 px-4 text-right">Allocation</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {data.eventWise.map((ev) => (
                <tr key={ev._id}>
                  <td className="py-3 px-4 font-semibold text-navy-900 flex items-center gap-2">
                    {ev.title} {ev.isDemoData && <DemoBadge compact />}
                  </td>
                  <td className="py-3 px-4"><Badge status={ev.status} /></td>
                  <td className="py-3 px-4 text-right tabular-nums text-xs text-slate-600">
                    {ev.confirmedSeats}/{ev.maxCapacity} ({ev.utilization}%)
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link to={`/organizer/events/${ev._id}`}>
                      <Button size="sm" variant="outline">Open Workspace</Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export function OrganizerAnalyticsPage() {
  return <OrganizerDashboard />;
}

export function ManageEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/events/mine?limit=50');
      setEvents(res.data.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.delete(`/events/${deleteTarget._id}`);
      toast.success('Draft event deleted.');
      setDeleteTarget(null);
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
      <PageHeader
        title="Manage Events"
        subtitle="Create, publish, monitor capacity, and operate your owned events."
        actions={
          <Link to="/organizer/events/new">
            <Button size="sm" variant="secondary"><PlusCircle className="h-4 w-4" /> New Event</Button>
          </Link>
        }
      />

      {events.length === 0 ? (
        <EmptyState
          title="No events created yet"
          description="Launch your first event to configure capacity, waitlists, QR check-in, and judging."
          action={<Link to="/organizer/events/new"><Button size="sm">Create Draft Event</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {events.map((ev) => {
            const cat = typeof ev.categoryId === 'object' ? (ev.categoryId as Category) : null;
            return (
              <Card key={ev._id} className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge status={ev.status} />
                      {ev.isDemoData && <DemoBadge compact />}
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">{cat?.name}</span>
                  </div>
                  <h3 className="font-display font-bold text-lg text-navy-900">{ev.title}</h3>
                  <p className="text-xs text-slate-500">
                    {formatDate(ev.eventDate)} &bull; {ev.venue} &bull; {ev.reservedSeats}/{ev.maxCapacity}{' '}
                    {ev.capacityUnit === 'TEAM' ? 'teams' : 'seats'}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    <Link to={`/organizer/events/${ev._id}`}>
                      <Button size="sm">Manage Workspace</Button>
                    </Link>
                    <Link to={`/organizer/events/${ev._id}/edit`}>
                      <Button size="sm" variant="outline">Edit</Button>
                    </Link>
                  </div>
                  {ev.status === 'draft' && (
                    <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => setDeleteTarget(ev)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={busy}
        title="Delete Draft Event?"
        message={`Permanently delete "${deleteTarget?.title}"? Only draft events with zero registrations can be deleted.`}
        confirmLabel="Delete Draft"
      />
    </div>
  );
}

function toInputDate(iso?: string, offsetDays = 0): string {
  const d = iso ? new Date(iso) : new Date(Date.now() + offsetDays * 86400 * 1000);
  return d.toISOString().slice(0, 16);
}

export function EventFormPage() {
  const { id } = useParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    categoryId: '',
    eventDate: toInputDate(undefined, 20).slice(0, 10),
    startTime: '09:30',
    endTime: '17:00',
    venue: '',
    regOpensAt: toInputDate(undefined, 0),
    regClosesAt: toInputDate(undefined, 18),
    maxCapacity: 50,
    participationType: 'individual' as 'individual' | 'team',
    capacityUnit: 'PARTICIPANT' as 'PARTICIPANT' | 'TEAM',
    minTeamSize: 2,
    maxTeamSize: 4,
    eligibility: 'Open to all VIT-AP University students.',
    rules: '',
    evaluationType: 'ranked' as 'none' | 'rubric' | 'ranked',
    informationalFee: 0,
    waitlistOfferHours: 24,
    waitlistPolicy: 'skip_to_fit' as 'skip_to_fit' | 'strict_fifo',
    certificatesEnabled: true,
    posterUrl: '',
  });

  useEffect(() => {
    api.get('/categories').then((res) => {
      const list = (res.data.data || []) as Category[];
      setCategories(list);
      if (!isEdit && list[0]) setForm((f) => ({ ...f, categoryId: f.categoryId || list[0]._id }));
    });
    if (isEdit) {
      api
        .get(`/events/${id}`)
        .then((res) => {
          const ev = res.data.data as EventItem;
          setForm({
            title: ev.title,
            description: ev.description,
            categoryId: typeof ev.categoryId === 'object' ? ev.categoryId._id : ev.categoryId,
            eventDate: ev.eventDate.slice(0, 10),
            startTime: ev.startTime,
            endTime: ev.endTime,
            venue: ev.venue,
            regOpensAt: toInputDate(ev.regOpensAt),
            regClosesAt: toInputDate(ev.regClosesAt),
            maxCapacity: ev.maxCapacity,
            participationType: ev.participationType,
            capacityUnit: ev.capacityUnit,
            minTeamSize: ev.minTeamSize,
            maxTeamSize: ev.maxTeamSize,
            eligibility: ev.eligibility,
            rules: ev.rules,
            evaluationType: ev.evaluationType,
            informationalFee: ev.informationalFee,
            waitlistOfferHours: ev.waitlistOfferHours,
            waitlistPolicy: ev.waitlistPolicy,
            certificatesEnabled: ev.certificatesEnabled,
            posterUrl: ev.posterUrl || '',
          });
        })
        .catch((err) => toast.error(getApiErrorMessage(err)))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        eventDate: new Date(form.eventDate).toISOString(),
        regOpensAt: new Date(form.regOpensAt).toISOString(),
        regClosesAt: new Date(form.regClosesAt).toISOString(),
        maxCapacity: Number(form.maxCapacity),
        informationalFee: Number(form.informationalFee),
        waitlistOfferHours: Number(form.waitlistOfferHours),
        minTeamSize: Number(form.minTeamSize),
        maxTeamSize: Number(form.maxTeamSize),
      };

      const res = isEdit
        ? await api.patch(`/events/${id}`, payload)
        : await api.post('/events', payload);

      const savedId = res.data.data._id;

      if (posterFile) {
        const fd = new FormData();
        fd.append('poster', posterFile);
        await api.post(`/events/${savedId}/poster`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      toast.success(isEdit ? 'Event updated!' : 'Draft event created!');
      navigate(`/organizer/events/${savedId}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageSkeleton />;

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title={isEdit ? 'Edit Event' : 'Create New Event'}
        subtitle="Events start in Draft status. Configure details and publish from the Event Workspace."
      />
      <Card className="p-6">
        <form onSubmit={submit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <FormField label="Event Title" required>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. CodeVerse 2027" className={inputCls} />
              </FormField>
            </div>
            <FormField label="Category" required>
              <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className={inputCls}>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </FormField>
            <FormField label="Venue" required>
              <input required value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} placeholder="Central Block Auditorium" className={inputCls} />
            </FormField>
          </div>

          <FormField label="Description" required>
            <textarea required rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Event Date" required>
              <input type="date" required value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Start Time" required>
              <input type="time" required value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="End Time" required>
              <input type="time" required value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className={inputCls} />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Registration Opens" required>
              <input type="datetime-local" required value={form.regOpensAt} onChange={(e) => setForm({ ...form, regOpensAt: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Registration Closes" required>
              <input type="datetime-local" required value={form.regClosesAt} onChange={(e) => setForm({ ...form, regClosesAt: e.target.value })} className={inputCls} />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Participation Type" required>
              <select
                value={form.participationType}
                onChange={(e) => {
                  const pt = e.target.value as 'individual' | 'team';
                  setForm({
                    ...form,
                    participationType: pt,
                    capacityUnit: pt === 'individual' ? 'PARTICIPANT' : 'TEAM',
                  });
                }}
                className={inputCls}
              >
                <option value="individual">Individual</option>
                <option value="team">Team</option>
              </select>
            </FormField>
            <FormField label="Maximum Capacity" required>
              <input type="number" min={1} max={5000} required value={form.maxCapacity} onChange={(e) => setForm({ ...form, maxCapacity: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <FormField label="Waitlist Offer Window (hrs)">
              <input type="number" min={1} max={168} value={form.waitlistOfferHours} onChange={(e) => setForm({ ...form, waitlistOfferHours: Number(e.target.value) })} className={inputCls} />
            </FormField>
          </div>

          {form.participationType === 'team' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-900/60 border border-slate-700/70">
              <FormField label="Capacity Unit">
                <select value={form.capacityUnit} onChange={(e) => setForm({ ...form, capacityUnit: e.target.value as 'TEAM' | 'PARTICIPANT' })} className={inputCls}>
                  <option value="TEAM">Per Team</option>
                  <option value="PARTICIPANT">Per Participant (No Split)</option>
                </select>
              </FormField>
              <FormField label="Min Team Size">
                <input type="number" min={2} max={20} value={form.minTeamSize} onChange={(e) => setForm({ ...form, minTeamSize: Number(e.target.value) })} className={inputCls} />
              </FormField>
              <FormField label="Max Team Size">
                <input type="number" min={2} max={20} value={form.maxTeamSize} onChange={(e) => setForm({ ...form, maxTeamSize: Number(e.target.value) })} className={inputCls} />
              </FormField>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Evaluation Type">
              <select value={form.evaluationType} onChange={(e) => setForm({ ...form, evaluationType: e.target.value as 'none' | 'rubric' | 'ranked' })} className={inputCls}>
                <option value="ranked">Ranked Leaderboard</option>
                <option value="rubric">Rubric Feedback Only</option>
                <option value="none">No Evaluation</option>
              </select>
            </FormField>
            <FormField label="Informational Fee (₹)" hint="Display only — no payment gateway">
              <input type="number" min={0} value={form.informationalFee} onChange={(e) => setForm({ ...form, informationalFee: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <FormField label="Waitlist Policy">
              <select value={form.waitlistPolicy} onChange={(e) => setForm({ ...form, waitlistPolicy: e.target.value as 'skip_to_fit' | 'strict_fifo' })} className={inputCls}>
                <option value="skip_to_fit">Skip Oversized Team to Fit</option>
                <option value="strict_fifo">Strict FIFO</option>
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Eligibility Requirements">
              <textarea rows={2} value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Rules & Guidelines">
              <textarea rows={2} value={form.rules} onChange={(e) => setForm({ ...form, rules: e.target.value })} className={inputCls} />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <FormField label="Upload Event Poster (GridFS)" hint="PNG, JPEG, or WebP up to 2 MB (SVG blocked)">
              <label className="flex items-center gap-2 px-3.5 py-2.5 border border-dashed border-slate-600 rounded-xl cursor-pointer hover:bg-white/5 text-xs text-slate-300">
                <Upload className="h-4 w-4" />
                <span className="truncate">{posterFile ? posterFile.name : 'Choose poster image...'}</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => setPosterFile(e.target.files?.[0] || null)} />
              </label>
            </FormField>
            <label className="flex items-center gap-2 text-sm text-slate-700 sm:mt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.certificatesEnabled}
                onChange={(e) => setForm({ ...form, certificatesEnabled: e.target.checked })}
              />
              Enable verifiable digital certificates on publish
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/[0.08]">
            <Button type="button" variant="outline" onClick={() => navigate('/organizer/events')}>Cancel</Button>
            <Button type="submit" loading={saving}>{isEdit ? 'Save Changes' : 'Create Draft Event'}</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
