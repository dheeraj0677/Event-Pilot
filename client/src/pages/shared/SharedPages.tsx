import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, KeyRound, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatRelativeTime, humanizeStatus } from '../../lib/format';
import { NotificationItem } from '../../types';
import { Badge, Button, Card, EmptyState, FormField, inputCls, PageHeader, PageSkeleton } from '../../components/ui';

export function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications?limit=40');
      setItems(res.data.data.items || []);
      setUnreadCount(res.data.data.unreadCount || 0);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const markOne = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const markAll = async () => {
    try {
      await api.post('/notifications/read-all');
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked read.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Notification Centre"
        subtitle="Stay updated on registrations, waitlist promotions, QR passes, assignments, and results."
        badge={unreadCount > 0 ? <Badge status="offered">{unreadCount} unread</Badge> : undefined}
        actions={
          unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={() => void markAll()}>
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </Button>
          )
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="All caught up"
          description="Notifications for event updates, offers, and results will show up here."
        />
      ) : (
        <Card className="divide-y divide-white/[0.07] overflow-hidden">
          {items.map((n) => (
            <div
              key={n._id}
              className={`p-4 flex items-start justify-between gap-4 transition ${
                n.isRead ? 'bg-transparent' : 'bg-cyan-400/[0.06]'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  {!n.isRead && <span className="h-2 w-2 rounded-full bg-burgundy-600" />}
                  <span className="font-semibold text-sm text-navy-900">{n.title}</span>
                  <span className="text-[11px] text-slate-400">{formatRelativeTime(n.createdAt)}</span>
                </div>
                <p className="text-xs text-slate-600">{n.message}</p>
                {n.actionUrl && (
                  <Link
                    to={n.actionUrl}
                    onClick={() => !n.isRead && void markOne(n._id)}
                    className="inline-block text-xs font-semibold text-burgundy-700 hover:underline pt-0.5"
                  >
                    Open details &rarr;
                  </Link>
                )}
              </div>
              {!n.isRead && (
                <Button size="sm" variant="ghost" onClick={() => void markOne(n._id)}>
                  Mark read
                </Button>
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

export function ProfilePage() {
  const { user, refreshMe } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    department: user?.department || '',
    rollNumber: user?.rollNumber || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
  });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/auth/me', form);
      await refreshMe();
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const changePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/auth/me/password', pw);
      setPw({ currentPassword: '', newPassword: '' });
      toast.success('Password updated and other sessions revoked.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="Account Profile" subtitle={`Signed in as ${humanizeStatus(user?.role || '')}`} />

      <Card className="p-6">
        <div className="flex items-center gap-3 pb-4 mb-5 border-b border-white/[0.08]">
          <div className="h-10 w-10 rounded-full bg-navy-900 text-white flex items-center justify-center">
            <UserIcon className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display font-bold text-navy-900">{user?.name}</div>
            <div className="text-xs text-slate-500">{user?.email}</div>
          </div>
          <Badge status="active" className="ml-auto">{humanizeStatus(user?.role || '')}</Badge>
        </div>

        <form onSubmit={saveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Full Name" required>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Roll Number">
              <input value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value.toUpperCase() })} className={`${inputCls} uppercase`} />
            </FormField>
            <FormField label="Department">
              <input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Phone">
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} />
            </FormField>
          </div>
          <FormField label="Bio">
            <textarea rows={2} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className={inputCls} />
          </FormField>
          <Button type="submit" loading={saving}>Save Changes</Button>
        </form>
      </Card>

      <Card className="p-6">
        <div className="flex items-center gap-2 font-display font-bold text-navy-900 mb-4">
          <KeyRound className="h-4 w-4 text-burgundy-700" />
          Change Password
        </div>
        <form onSubmit={changePw} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Current Password" required>
            <input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label="New Password" hint="8+ chars, 1 uppercase, 1 number" required>
            <input type="password" required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} className={inputCls} />
          </FormField>
          <div className="sm:col-span-2">
            <Button type="submit" variant="outline" loading={saving}>Update Password</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
