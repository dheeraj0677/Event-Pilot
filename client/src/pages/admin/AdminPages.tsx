import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Plus, ShieldCheck, Tags, Trash2, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDate, formatDateTime, humanizeStatus } from '../../lib/format';
import { AuditLogItem, Category, EventItem, User, UserRole } from '../../types';
import { Badge, Button, Card, ErrorState, FormField, inputCls, Modal, PageHeader, PageSkeleton, StatCard } from '../../components/ui';
import { CapacityBarChart, DistributionDoughnutChart, TrendLineChart } from '../../components/charts/Charts';
import { DemoBadge } from '../../components/common/Shared';

export function AdminDashboard() {
  const [data, setData] = useState<{
    containsDemoData: boolean;
    kpis: Record<string, number>;
    usersByRole: Array<{ role: string; count: number }>;
    eventsByStatus: Array<{ status: string; count: number }>;
    registrationTrends: Array<{ date: string; count: number }>;
    topEvents: Array<{ _id: string; title: string; confirmedSeats: number; maxCapacity: number; status: string; utilization: number; isDemoData?: boolean }>;
    recentActivity: AuditLogItem[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/analytics');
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
        title="Platform Administration"
        subtitle="System-wide telemetry, event health, and governance across EventPilot."
        badge={data.containsDemoData ? <DemoBadge /> : undefined}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Active Users" value={data.kpis.totalUsers} icon={<Users className="h-4 w-4" />} accent="navy" />
        <StatCard label="Total Events" value={data.kpis.totalEvents} hint={`${data.kpis.upcomingEvents} upcoming • ${data.kpis.completedEvents} done`} icon={<Calendar className="h-4 w-4" />} accent="burgundy" />
        <StatCard label="Registrations" value={data.kpis.totalRegistrations} hint={`${data.kpis.waitlistedParticipants} waitlisted`} icon={<CheckCircle2 className="h-4 w-4" />} accent="teal" />
        <StatCard label="Attendance Rate" value={`${data.kpis.attendanceRate}%`} hint={`Utilization: ${data.kpis.capacityUtilization}%`} icon={<ShieldCheck className="h-4 w-4" />} accent="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 lg:col-span-2">
          <h3 className="font-display font-bold text-navy-900 mb-3">Platform Registration Trend</h3>
          <TrendLineChart
            labels={data.registrationTrends.map((t) => t.date.slice(5))}
            values={data.registrationTrends.map((t) => t.count)}
          />
        </Card>
        <Card className="p-5">
          <h3 className="font-display font-bold text-navy-900 mb-3">Users by Role</h3>
          <DistributionDoughnutChart
            labels={data.usersByRole.map((u) => humanizeStatus(u.role))}
            values={data.usersByRole.map((u) => u.count)}
          />
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h3 className="font-display font-bold text-navy-900 mb-3">Top Events by Allocation</h3>
          <CapacityBarChart
            labels={data.topEvents.slice(0, 5).map((e) => e.title.slice(0, 14))}
            values={data.topEvents.slice(0, 5).map((e) => e.confirmedSeats)}
            secondaryValues={data.topEvents.slice(0, 5).map((e) => e.maxCapacity)}
          />
        </Card>

        <Card className="p-5">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-display font-bold text-navy-900">Recent Audit Activity</h3>
            <Link to="/admin/audit-logs" className="text-xs font-semibold text-burgundy-700 hover:underline">View logs</Link>
          </div>
          <div className="divide-y divide-white/[0.07]">
            {data.recentActivity.slice(0, 6).map((a) => (
              <div key={a._id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                <div>
                  <span className="font-mono font-semibold text-navy-900">{a.action}</span>
                  <div className="text-slate-500">{a.actorId?.name || 'System'} ({a.actorRole})</div>
                </div>
                <span className="text-slate-400 whitespace-nowrap tabular-nums">{formatDateTime(a.createdAt)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function AdminAnalyticsPage() {
  return <AdminDashboard />;
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'organizer' as UserRole, department: 'CSE' });

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '80' });
      if (roleFilter) params.set('role', roleFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get(`/admin/users?${params.toString()}`);
      setUsers(res.data.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => void load(), 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter, search]);

  const changeStatus = async (userId: string, status: 'active' | 'suspended' | 'deactivated') => {
    try {
      await api.patch(`/admin/users/${userId}/status`, { status, reason: 'Admin moderation action' });
      toast.success(`User status updated to ${status}.`);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const createAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/admin/users', newUser);
      toast.success(`Created ${newUser.role} account!`);
      setCreateOpen(false);
      setNewUser({ name: '', email: '', password: '', role: 'organizer', department: 'CSE' });
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Privileged Accounts"
        subtitle="Manage student, organizer, volunteer, and judge accounts with instant suspension enforcement."
        actions={
          <Button size="sm" variant="secondary" onClick={() => setCreateOpen(true)}>
            <UserPlus className="h-4 w-4" /> Provision Account
          </Button>
        }
      />

      <Card className="p-4 flex flex-col sm:flex-row gap-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, roll no..." className={inputCls} />
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className={`${inputCls} sm:w-52`}>
          <option value="">All Roles</option>
          <option value="admin">Admin</option>
          <option value="organizer">Organizer</option>
          <option value="student">Student</option>
          <option value="volunteer">Volunteer</option>
          <option value="judge">Judge</option>
        </select>
      </Card>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-8"><PageSkeleton /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] uppercase tracking-wider text-[#64748B]">
                <tr>
                  <th className="py-3 px-4 text-left">User</th>
                  <th className="py-3 px-4 text-left">Role</th>
                  <th className="py-3 px-4 text-left">Department</th>
                  <th className="py-3 px-4 text-left">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-navy-900">{u.name}</div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </td>
                    <td className="py-3 px-4"><Badge>{humanizeStatus(u.role)}</Badge></td>
                    <td className="py-3 px-4 text-xs text-slate-600">{u.department || '—'}</td>
                    <td className="py-3 px-4"><Badge status={u.status} /></td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {u.role !== 'admin' && (
                        u.status === 'active' ? (
                          <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => void changeStatus(u._id, 'suspended')}>
                            Suspend
                          </Button>
                        ) : (
                          <Button size="sm" variant="ghost" className="text-teal-700" onClick={() => void changeStatus(u._id, 'active')}>
                            Restore
                          </Button>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Provision Privileged Account">
        <form onSubmit={createAccount} className="space-y-4">
          <FormField label="Full Name" required>
            <input required value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label="Email" required>
            <input type="email" required value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} className={inputCls} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Role" required>
              <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value as UserRole })} className={inputCls}>
                <option value="organizer">Organizer</option>
                <option value="volunteer">Volunteer</option>
                <option value="judge">Judge</option>
                <option value="admin">Admin</option>
              </select>
            </FormField>
            <FormField label="Department">
              <input value={newUser.department} onChange={(e) => setNewUser({ ...newUser, department: e.target.value })} className={inputCls} />
            </FormField>
          </div>
          <FormField label="Initial Password" required>
            <input type="password" required minLength={8} value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} className={inputCls} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>Create Account</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/events?limit=100')
      .then((res) => setEvents(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader title="All Platform Events" subtitle="Oversight across every organizer, including drafts and cancelled events." />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="py-3 px-4 text-left">Event</th>
                <th className="py-3 px-4 text-left">Organizer</th>
                <th className="py-3 px-4 text-left">Date</th>
                <th className="py-3 px-4 text-left">Status</th>
                <th className="py-3 px-4 text-right">Allocation</th>
                <th className="py-3 px-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {events.map((ev) => {
                const org = typeof ev.organizerId === 'object' ? ev.organizerId : null;
                return (
                  <tr key={ev._id}>
                    <td className="py-3 px-4 font-semibold text-navy-900">{ev.title}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{org?.name}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{formatDate(ev.eventDate)}</td>
                    <td className="py-3 px-4"><Badge status={ev.status} /></td>
                    <td className="py-3 px-4 text-right text-xs tabular-nums">{ev.reservedSeats}/{ev.maxCapacity}</td>
                    <td className="py-3 px-4 text-right">
                      <Link to={`/organizer/events/${ev._id}`}>
                        <Button size="sm" variant="outline">Workspace</Button>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({ name: '', description: '', colorToken: 'navy' as Category['colorToken'] });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/categories?includeInactive=true');
      setCategories(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/categories', form);
      toast.success('Category created.');
      setForm({ name: '', description: '', colorToken: 'navy' });
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader title="Event Categories" subtitle="Configure platform-wide event classifications." />
      <Card className="p-5">
        <form onSubmit={add} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <FormField label="Name" required>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Cybersecurity" className={inputCls} />
          </FormField>
          <FormField label="Description">
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label="Banner Color">
            <select value={form.colorToken} onChange={(e) => setForm({ ...form, colorToken: e.target.value as Category['colorToken'] })} className={inputCls}>
              <option value="navy">Deep Navy</option>
              <option value="burgundy">Burgundy</option>
              <option value="teal">Teal</option>
              <option value="indigo">Indigo</option>
              <option value="amber">Amber</option>
              <option value="slate">Slate</option>
            </select>
          </FormField>
          <Button type="submit"><Plus className="h-4 w-4" /> Add Category</Button>
        </form>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((c) => (
          <Card key={c._id} className="p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-display font-bold text-navy-900"><Tags className="h-4 w-4 text-burgundy-700" />{c.name}</span>
                <Badge status={c.isActive ? 'active' : 'deactivated'}>{c.isActive ? 'Active' : 'Inactive'}</Badge>
              </div>
              <p className="text-xs text-slate-500 mt-1">{c.description || 'No description'}</p>
            </div>
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="ghost"
                className="text-rose-600"
                onClick={async () => {
                  await api.delete(`/categories/${c._id}`);
                  toast.success('Category updated.');
                  await load();
                }}
              >
                <Trash2 className="h-3.5 w-3.5" /> {c.isActive ? 'Deactivate/Delete' : 'Remove'}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: '60' });
    if (actionFilter.trim()) params.set('action', actionFilter.trim());
    api
      .get(`/admin/audit-logs?${params.toString()}`)
      .then((res) => setLogs(res.data.data || []))
      .finally(() => setLoading(false));
  }, [actionFilter]);

  return (
    <div className="space-y-6">
      <PageHeader title="Administrative Audit Logs" subtitle="Immutable history of sensitive operations, overrides, suspensions, and score revisions." />
      <input value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} placeholder="Filter action (e.g. waitlist, attendance, admin)..." className={`${inputCls} max-w-md`} />
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-8"><PageSkeleton /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] uppercase tracking-wider text-[#64748B]">
                <tr>
                  <th className="py-3 px-4 text-left">Timestamp</th>
                  <th className="py-3 px-4 text-left">Action</th>
                  <th className="py-3 px-4 text-left">Actor</th>
                  <th className="py-3 px-4 text-left">Event</th>
                  <th className="py-3 px-4 text-left">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {logs.map((l) => (
                  <tr key={l._id}>
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">{formatDateTime(l.createdAt)}</td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-navy-900">{l.action}</td>
                    <td className="py-3 px-4 text-xs text-slate-700">{l.actorId?.name || 'System'} <span className="text-slate-400">({l.actorRole})</span></td>
                    <td className="py-3 px-4 text-xs text-slate-600">{l.eventId?.title || '—'}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 max-w-xs truncate">{JSON.stringify(l.metadata)}</td>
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
