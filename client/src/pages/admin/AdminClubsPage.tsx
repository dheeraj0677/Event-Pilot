import React, { useEffect, useState } from 'react';
import { BadgeCheck, Building2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../lib/api';
import { Category, Club } from '../../types';
import { Badge, Button, Card, FormField, inputCls, Modal, PageHeader, PageSkeleton } from '../../components/ui';

interface AdminClubRow extends Club {
  eventsCount?: number;
  confirmedTotal?: number;
}

export function AdminClubsPage() {
  const [clubs, setClubs] = useState<AdminClubRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: '',
    officialEmail: '',
    adminName: '',
    password: '',
    tagline: '',
    categoryId: '',
    instagramHandle: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [cRes, catRes] = await Promise.all([api.get('/admin/clubs'), api.get('/categories')]);
      setClubs(cRes.data.data || []);
      const cats = (catRes.data.data || []) as Category[];
      setCategories(cats);
      if (cats[0] && !form.categoryId) setForm((f) => ({ ...f, categoryId: cats[0]._id }));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createClub = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/admin/clubs', form);
      toast.success(`Approved "${form.name}"! They can now log in via Google or credentials.`);
      setOpen(false);
      setForm({ name: '', officialEmail: '', adminName: '', password: '', tagline: '', categoryId: categories[0]?._id || '', instagramHandle: '' });
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (club: AdminClubRow) => {
    const next = club.status === 'active' ? 'suspended' : 'active';
    try {
      await api.patch(`/admin/clubs/${club._id}/status`, { status: next });
      toast.success(`${club.name} marked ${next}.`);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clubs & Approvals"
        subtitle="Approve official club email IDs so clubs can sign in via Google Sign-In or credentials."
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Register Club</Button>}
      />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#FAF9F5] border-b border-[#ECEAE3] text-[11px] uppercase tracking-wider text-[#686B64]">
              <tr>
                <th className="py-3 px-4 text-left">Club</th>
                <th className="py-3 px-4 text-left">Official Email</th>
                <th className="py-3 px-4 text-center">Events</th>
                <th className="py-3 px-4 text-center">Followers</th>
                <th className="py-3 px-4 text-left">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEAE3]">
              {clubs.map((c) => (
                <tr key={c._id} className="hover:bg-[#FAF9F5]">
                  <td className="py-3 px-4 font-semibold text-[#163A2F]">
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="h-4 w-4 text-[#1F5E48]" />
                      {c.name}
                      {c.verified && <BadgeCheck className="h-4 w-4 text-[#1F5E48]" />}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-[#525651]">{c.officialEmail}</td>
                  <td className="py-3 px-4 text-center text-xs tabular-nums">{c.eventsCount || 0}</td>
                  <td className="py-3 px-4 text-center text-xs tabular-nums">{c.followersCount}</td>
                  <td className="py-3 px-4"><Badge status={c.status} /></td>
                  <td className="py-3 px-4 text-right">
                    <Button size="sm" variant="ghost" onClick={() => void toggleStatus(c)}>
                      {c.status === 'active' ? 'Suspend' : 'Activate'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Register Official Campus Club" description="The club email can log in immediately using Google Sign-In or the initial password.">
        <form onSubmit={createClub} className="space-y-4">
          <FormField label="Club Name" required><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Cloud Computing Club" className={inputCls} /></FormField>
          <FormField label="Official Club Email ID" required><input type="email" required value={form.officialEmail} onChange={(e) => setForm({ ...form, officialEmail: e.target.value })} placeholder="cloudclub@vitap.ac.in" className={inputCls} /></FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Coordinator Name" required><input required value={form.adminName} onChange={(e) => setForm({ ...form, adminName: e.target.value })} className={inputCls} /></FormField>
            <FormField label="Category">
              <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className={inputCls}>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </FormField>
          </div>
          <FormField label="Initial Password" required><input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputCls} /></FormField>
          <FormField label="Tagline"><input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className={inputCls} /></FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={busy}>Approve &amp; Create Club</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
