import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Building2, Calendar, Copy, PlusCircle, Trash2, Upload, Users } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { Category, Club, EventItem } from '../../types';
import { Badge, Button, Card, EmptyState, ErrorState, FormField, inputCls, PageHeader, PageSkeleton, StatCard } from '../../components/ui';
import { CapacityBarChart } from '../../components/charts/Charts';
import { ConfirmDialog, DemoBadge } from '../../components/common/Shared';

export function ClubDashboard() {
  const [data, setData] = useState<{
    containsDemoData: boolean;
    kpis: Record<string, number>;
    eventWise: Array<{ _id: string; title: string; slug: string; status: string; eventDate: string; confirmedSeats: number; maxCapacity: number; utilization: number; formFieldsCount: number; isDemoData?: boolean }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/club/analytics');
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
        title="Club Dashboard"
        subtitle="Manage only your club’s events, custom registration forms, and registrant exports."
        badge={data.containsDemoData ? <DemoBadge /> : undefined}
        actions={<Link to="/club/events/new"><Button size="sm"><PlusCircle className="h-4 w-4" /> Create Event</Button></Link>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Club Events" value={data.kpis.totalEvents} hint={`${data.kpis.upcomingEvents} upcoming`} icon={<Calendar className="h-4 w-4" />} accent="navy" />
        <StatCard label="Total Confirmed" value={data.kpis.confirmedParticipants} icon={<Users className="h-4 w-4" />} accent="teal" />
        <StatCard label="Waitlist Holds" value={data.kpis.waitlistedParticipants} icon={<Building2 className="h-4 w-4" />} accent="amber" />
        <StatCard label="Utilization" value={`${data.kpis.capacityUtilization}%`} icon={<BarChart3 className="h-4 w-4" />} accent="burgundy" />
      </div>

      {data.eventWise.length > 0 && (
        <Card className="p-5">
          <h3 className="font-display text-lg font-semibold text-[#163A2F] mb-3">Registrations vs. Capacity</h3>
          <CapacityBarChart
            labels={data.eventWise.slice(0, 6).map((e) => e.title.slice(0, 16))}
            values={data.eventWise.slice(0, 6).map((e) => e.confirmedSeats)}
            secondaryValues={data.eventWise.slice(0, 6).map((e) => e.maxCapacity)}
          />
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#ECEAE3] flex justify-between items-center">
          <h3 className="font-display text-lg font-semibold text-[#163A2F]">Your Club Events</h3>
          <Link to="/club/events" className="text-xs font-semibold text-[#BF5333] hover:underline">Manage all</Link>
        </div>
        {data.eventWise.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No events published yet"
              description="Create your first event, build its registration form, and share it with all VIT-AP students."
              action={<Link to="/club/events/new"><Button size="sm">Create Event</Button></Link>}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#FAF9F5] border-b border-[#ECEAE3] text-[11px] uppercase tracking-wider text-[#686B64]">
                <tr>
                  <th className="py-3 px-4 text-left">Event</th>
                  <th className="py-3 px-4 text-left">Status</th>
                  <th className="py-3 px-4 text-center">Form Fields</th>
                  <th className="py-3 px-4 text-right">Registrations</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE3]">
                {data.eventWise.map((ev) => (
                  <tr key={ev._id} className="hover:bg-[#FAF9F5]">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#163A2F]">{ev.title}</div>
                      <div className="text-xs text-[#686B64]">{formatDate(ev.eventDate)}</div>
                    </td>
                    <td className="py-3 px-4"><Badge status={ev.status} /></td>
                    <td className="py-3 px-4 text-center text-xs tabular-nums text-[#525651]">{ev.formFieldsCount}</td>
                    <td className="py-3 px-4 text-right text-xs font-semibold tabular-nums text-[#163A2F]">
                      {ev.confirmedSeats} / {ev.maxCapacity} ({ev.utilization}%)
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link to={`/club/events/${ev._id}`}>
                        <Button size="sm" variant="outline">Manage &amp; Export</Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export function ClubEventsListPage() {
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

  const cloneEvent = async (ev: EventItem) => {
    try {
      await api.post(`/events/${ev._id}/clone`);
      toast.success(`Cloned "${ev.title}" as a new draft!`);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.delete(`/events/${deleteTarget._id}`);
      toast.success('Draft deleted.');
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
        title="My Club Events"
        subtitle="Only events created under your club are visible here."
        actions={<Link to="/club/events/new"><Button size="sm"><PlusCircle className="h-4 w-4" /> New Event</Button></Link>}
      />

      {events.length === 0 ? (
        <EmptyState
          title="No events yet"
          description="Publish your first campus event so students can discover and register."
          action={<Link to="/club/events/new"><Button size="sm">Create Event</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {events.map((ev) => {
            const cat = typeof ev.categoryId === 'object' ? (ev.categoryId as Category) : null;
            return (
              <Card key={ev._id} className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge status={ev.status} />
                      {ev.isDemoData && <DemoBadge compact />}
                    </div>
                    <span className="text-[11px] text-[#686B64]">{cat?.name}</span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#163A2F]">{ev.title}</h3>
                  <p className="text-xs text-[#686B64]">
                    {formatDate(ev.eventDate)} &bull; {ev.venue} &bull; {ev.confirmedSeats}/{ev.maxCapacity}{' '}
                    {ev.capacityUnit === 'TEAM' ? 'teams' : 'seats'}
                  </p>
                  <p className="text-xs text-[#1F5E48] font-medium">
                    Custom Form: {ev.registrationFormFields?.length || 0} field(s)
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#ECEAE3]">
                  <div className="flex flex-wrap gap-2">
                    <Link to={`/club/events/${ev._id}`}><Button size="sm">Form, Roster &amp; Export</Button></Link>
                    <Link to={`/club/events/${ev._id}/edit`}><Button size="sm" variant="outline">Edit</Button></Link>
                    <Button size="sm" variant="ghost" onClick={() => void cloneEvent(ev)} title="Duplicate event">
                      <Copy className="h-3.5 w-3.5" /> Clone
                    </Button>
                  </div>
                  {ev.status === 'draft' && (
                    <Button size="sm" variant="ghost" className="text-[#BF5333]" onClick={() => setDeleteTarget(ev)}>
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
        message={`Delete "${deleteTarget?.title}" permanently?`}
        confirmLabel="Delete Draft"
      />
    </div>
  );
}

export function ClubProfilePage() {
  const [club, setClub] = useState<Club | null>(null);
  const [form, setForm] = useState({ name: '', tagline: '', description: '', instagramHandle: '', websiteUrl: '' });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/club/profile');
      const c = res.data.data as Club;
      setClub(c);
      setForm({
        name: c.name || '',
        tagline: c.tagline || '',
        description: c.description || '',
        instagramHandle: c.instagramHandle || '',
        websiteUrl: c.websiteUrl || '',
      });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/club/profile', form);
      if (logoFile) {
        const fd = new FormData();
        fd.append('logo', logoFile);
        await api.post('/club/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        setLogoFile(null);
      }
      toast.success('Club profile updated!');
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageSkeleton />;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Club Profile" subtitle="Keep your public club page fresh so students recognize and follow your events." />
      <Card className="p-6">
        <div className="flex items-center gap-4 pb-5 mb-5 border-b border-[#ECEAE3]">
          <div className="h-14 w-14 rounded-xl bg-[#163A2F] text-white flex items-center justify-center font-display text-2xl font-bold overflow-hidden">
            {club?.logoEndpoint ? <img src={club.logoEndpoint} alt={club.name} className="w-full h-full object-cover" /> : club?.name?.charAt(0)}
          </div>
          <div>
            <div className="font-display text-xl font-semibold text-[#163A2F]">{club?.name}</div>
            <div className="text-xs text-[#686B64]">{club?.officialEmail} &bull; {club?.followersCount} follower(s)</div>
          </div>
        </div>
        <form onSubmit={save} className="space-y-4">
          <FormField label="Club Name" required><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} /></FormField>
          <FormField label="Short Tagline"><input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className={inputCls} /></FormField>
          <FormField label="Description"><textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} /></FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Instagram Handle"><input value={form.instagramHandle} onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })} placeholder="yourclub_vitap" className={inputCls} /></FormField>
            <FormField label="Website URL"><input value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} placeholder="https://..." className={inputCls} /></FormField>
          </div>
          <FormField label="Upload Club Logo (PNG/JPEG/WebP, max 2 MB)">
            <label className="flex items-center gap-2 px-3.5 py-2 border border-dashed border-[#D4D1C6] rounded-lg cursor-pointer hover:bg-[#FAF9F5] text-xs text-[#525651]">
              <Upload className="h-4 w-4" />
              <span>{logoFile ? logoFile.name : 'Choose logo image...'}</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} />
            </label>
          </FormField>
          <Button type="submit" loading={saving}>Save Club Profile</Button>
        </form>
      </Card>
    </div>
  );
}
