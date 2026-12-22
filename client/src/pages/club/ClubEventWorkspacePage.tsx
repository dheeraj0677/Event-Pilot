import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Download,
  FileSpreadsheet,
  FileText,
  Megaphone,
  Plus,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDate, formatDateTime } from '../../lib/format';
import { EventItem, FormField as CustomFormField, FormFieldType, Registration } from '../../types';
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
import { DemoBadge } from '../../components/common/Shared';

const TABS = ['Overview', 'Registration Form', 'Registrations', 'Announcements'] as const;
type TabKey = (typeof TABS)[number];

const FIELD_TYPES: Array<{ value: FormFieldType; label: string }> = [
  { value: 'text', label: 'Short Text' },
  { value: 'textarea', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone Number' },
  { value: 'number', label: 'Number' },
  { value: 'select', label: 'Dropdown' },
  { value: 'radio', label: 'Single Choice' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'boolean', label: 'Agreement Checkbox' },
];

const FORM_PRESETS: Record<string, CustomFormField[]> = {
  basic: [
    { id: 'year', type: 'select', label: 'Year of Study', required: true, options: ['1st Year', '2nd Year', '3rd Year', '4th Year'], displayOrder: 0 },
    { id: 'branch', type: 'text', label: 'Branch / Specialization', placeholder: 'e.g. CSE-AI&ML', required: true, options: [], displayOrder: 1 },
    { id: 'whatsapp', type: 'phone', label: 'WhatsApp Number', required: true, options: [], displayOrder: 2 },
  ],
  hackathon: [
    { id: 'track', type: 'select', label: 'Hackathon Track', required: true, options: ['AI & ML', 'Web / App', 'IoT', 'Open Innovation'], displayOrder: 0 },
    { id: 'github', type: 'text', label: 'GitHub Profile / Handle', required: true, options: [], displayOrder: 1 },
    { id: 'experience', type: 'radio', label: 'Experience Level', required: true, options: ['Beginner', 'Intermediate', 'Advanced'], displayOrder: 2 },
    { id: 'idea', type: 'textarea', label: 'Brief Project Idea (Optional)', required: false, options: [], displayOrder: 3 },
  ],
  workshop: [
    { id: 'laptop', type: 'boolean', label: 'I will bring my own laptop and charger', required: true, options: [], displayOrder: 0 },
    { id: 'prior', type: 'radio', label: 'Prior Familiarity', required: true, options: ['Complete Beginner', 'Some Basics', 'Hands-on Experience'], displayOrder: 1 },
    { id: 'questions', type: 'textarea', label: 'Topics you want covered', required: false, options: [], displayOrder: 2 },
  ],
};

const BUILTIN_EXPORT_COLS = [
  { key: 'registrationCode', label: 'Reg Code' },
  { key: 'name', label: 'Student Name' },
  { key: 'rollNumber', label: 'Roll Number' },
  { key: 'email', label: 'Email' },
  { key: 'department', label: 'Department' },
  { key: 'phone', label: 'Phone' },
  { key: 'status', label: 'Status' },
  { key: 'registeredAt', label: 'Registered At' },
];

export function ClubEventWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<TabKey>('Overview');
  const [event, setEvent] = useState<EventItem | null>(null);
  const [regs, setRegs] = useState<Registration[]>([]);
  const [fields, setFields] = useState<CustomFormField[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  // Export modal
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<'xlsx' | 'csv' | 'pdf'>('xlsx');
  const [exportStatus, setExportStatus] = useState('all');
  const [exportCols, setExportCols] = useState<string[]>([]);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [evRes, regRes] = await Promise.all([
        api.get(`/events/${id}`),
        api.get(`/events/${id}/registrations?limit=200`).catch(() => ({ data: { data: [] } })),
      ]);
      const ev = evRes.data.data as EventItem;
      setEvent(ev);
      const existingFields = (ev.registrationFormFields || []) as CustomFormField[];
      setFields(existingFields);
      setRegs(regRes.data.data || []);
      setExportCols([
        'registrationCode',
        'name',
        'rollNumber',
        'email',
        'status',
        ...existingFields.map((f) => `form:${f.id}`),
      ]);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const changeStatus = async (status: string) => {
    if (!event) return;
    setBusy(true);
    try {
      await api.patch(`/events/${event._id}/status`, { status });
      toast.success(`Event status updated to ${status.replace('_', ' ')}.`);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const addField = () => {
    const idx = fields.length + 1;
    setFields([
      ...fields,
      {
        id: `q_${Date.now().toString(36).slice(-4)}_${idx}`,
        type: 'text',
        label: `Question ${idx}`,
        placeholder: '',
        helperText: '',
        required: false,
        options: [],
        displayOrder: idx,
      },
    ]);
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    const copy = [...fields];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    setFields(copy);
  };

  const saveForm = async () => {
    if (!event) return;
    setBusy(true);
    try {
      const res = await api.put(`/events/${event._id}/form`, { fields });
      setFields(res.data.data || []);
      toast.success('Custom registration form saved!');
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const postAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    setBusy(true);
    try {
      await api.post(`/events/${event._id}/announcements`, { title: annTitle, body: annBody });
      setAnnTitle('');
      setAnnBody('');
      toast.success('Announcement posted & registered students notified!');
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const runExport = async () => {
    if (!event) return;
    setBusy(true);
    try {
      const res = await api.post(
        `/events/${event._id}/export`,
        { format: exportFormat, status: exportStatus, columns: exportCols },
        { responseType: 'blob' }
      );
      const url = URL.createObjectURL(res.data as Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${event.slug}-registrations.${exportFormat}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${exportFormat.toUpperCase()} export!`);
      setExportOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <PageSkeleton />;
  if (error || !event) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <Link to="/club/events" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#686B64] hover:text-[#163A2F]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to My Club Events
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
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => setExportOpen(true)}>
              <Download className="h-3.5 w-3.5" /> Export Data
            </Button>
            <Link to={`/club/events/${event._id}/edit`}>
              <Button size="sm" variant="outline">Edit Details</Button>
            </Link>
            <Link to={`/events/${event.slug}`}>
              <Button size="sm" variant="ghost">Public View</Button>
            </Link>
          </div>
        }
      />

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-[#DFDDD3]">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition ${
              tab === t
                ? 'border-[#163A2F] text-[#163A2F]'
                : 'border-transparent text-[#686B64] hover:text-[#163A2F]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* TAB: Overview */}
      {tab === 'Overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Confirmed" value={`${event.confirmedSeats} / ${event.maxCapacity}`} hint={event.capacityUnit} accent="teal" />
            <StatCard label="Waitlist Holds" value={event.heldSeats} accent="amber" />
            <StatCard label="Form Fields" value={fields.length} hint="Custom fields" accent="navy" />
            <StatCard label="Announcements" value={event.announcements?.length || 0} accent="burgundy" />
          </div>

          <Card className="p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#163A2F]">Event Controls</h3>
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
                <Button size="sm" variant="danger" loading={busy} onClick={() => void changeStatus('cancelled')}>Cancel Event</Button>
              )}
            </div>
          </Card>

          <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FAF9F5]">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#163A2F]">Export Registrations</h3>
              <p className="text-xs text-[#686B64]">Download customized student responses as Excel (`.xlsx`), CSV (`.csv`), or branded PDF (`.pdf`).</p>
            </div>
            <Button onClick={() => setExportOpen(true)}>
              <FileSpreadsheet className="h-4 w-4" /> Choose Format &amp; Columns
            </Button>
          </Card>
        </div>
      )}

      {/* TAB: Custom Registration Form Builder */}
      {tab === 'Registration Form' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <Card className="p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#163A2F]">Form Builder</h3>
                <p className="text-xs text-[#686B64]">Students answer these exact fields when registering.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setFields(FORM_PRESETS.basic)}>Basic Preset</Button>
                <Button size="sm" variant="outline" onClick={() => setFields(FORM_PRESETS.hackathon)}>Hackathon Preset</Button>
                <Button size="sm" variant="outline" onClick={() => setFields(FORM_PRESETS.workshop)}>Workshop Preset</Button>
              </div>
            </Card>

            {fields.length === 0 ? (
              <EmptyState
                title="No custom fields yet"
                description="Use a preset above or add your own custom questions."
                action={<Button size="sm" onClick={addField}><Plus className="h-3.5 w-3.5" /> Add Field</Button>}
              />
            ) : (
              <div className="space-y-3">
                {fields.map((f, idx) => (
                  <Card key={f.id} className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#686B64]">FIELD {idx + 1}</span>
                      <div className="flex items-center gap-1">
                        <button onClick={() => moveField(idx, -1)} className="p-1 text-[#686B64] hover:text-[#163A2F]" aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                        <button onClick={() => moveField(idx, 1)} className="p-1 text-[#686B64] hover:text-[#163A2F]" aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
                        <button onClick={() => setFields(fields.filter((_, i) => i !== idx))} className="p-1 text-[#BF5333] hover:bg-[#FDF3F0] rounded" aria-label="Delete field"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <input
                          value={f.label}
                          onChange={(e) => {
                            const copy = [...fields];
                            copy[idx] = { ...copy[idx], label: e.target.value };
                            setFields(copy);
                          }}
                          placeholder="Question label"
                          className={inputCls}
                        />
                      </div>
                      <select
                        value={f.type}
                        onChange={(e) => {
                          const copy = [...fields];
                          copy[idx] = { ...copy[idx], type: e.target.value as FormFieldType };
                          setFields(copy);
                        }}
                        className={inputCls}
                      >
                        {FIELD_TYPES.map((ft) => <option key={ft.value} value={ft.value}>{ft.label}</option>)}
                      </select>
                    </div>
                    {['select', 'radio', 'checkbox'].includes(f.type) && (
                      <FormField label="Options (comma separated)" required>
                        <input
                          value={f.options.join(', ')}
                          onChange={(e) => {
                            const copy = [...fields];
                            copy[idx] = {
                              ...copy[idx],
                              options: e.target.value.split(',').map((o) => o.trimStart()),
                            };
                            setFields(copy);
                          }}
                          placeholder="Option A, Option B, Option C"
                          className={inputCls}
                        />
                      </FormField>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3D423E] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={f.required}
                          onChange={(e) => {
                            const copy = [...fields];
                            copy[idx] = { ...copy[idx], required: e.target.checked };
                            setFields(copy);
                          }}
                        />
                        Required field
                      </label>
                      <input
                        value={f.placeholder || ''}
                        onChange={(e) => {
                          const copy = [...fields];
                          copy[idx] = { ...copy[idx], placeholder: e.target.value };
                          setFields(copy);
                        }}
                        placeholder="Optional placeholder..."
                        className={`${inputCls} sm:w-56 text-xs py-1.5`}
                      />
                    </div>
                  </Card>
                ))}
              </div>
            )}

            <div className="flex justify-between gap-2 pt-2">
              <Button variant="outline" onClick={addField}><Plus className="h-4 w-4" /> Add Question</Button>
              <Button loading={busy} onClick={() => void saveForm()}>Save Registration Form</Button>
            </div>
          </div>

          {/* Live Preview */}
          <div className="lg:col-span-5">
            <Card className="p-6 sticky top-24 space-y-4 bg-[#FAF9F5]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#BF5333]">Live Student Preview</div>
              <h4 className="font-display text-xl font-semibold text-[#163A2F]">{event.title}</h4>
              <div className="space-y-3 pt-2 border-t border-[#DFDDD3]">
                {fields.length === 0 ? (
                  <p className="text-xs text-[#686B64]">No extra questions — students can register in one click using their profile.</p>
                ) : (
                  fields.map((f) => (
                    <FormField key={f.id} label={f.label} required={f.required}>
                      {f.type === 'textarea' ? (
                        <textarea disabled rows={2} placeholder={f.placeholder} className={`${inputCls} opacity-75`} />
                      ) : f.type === 'select' ? (
                        <select disabled className={`${inputCls} opacity-75`}>
                          <option>Select an option...</option>
                          {f.options.map((o) => <option key={o}>{o}</option>)}
                        </select>
                      ) : f.type === 'radio' ? (
                        <div className="space-y-1 text-xs text-[#525651]">
                          {f.options.map((o) => <div key={o} className="flex items-center gap-2"><input type="radio" disabled /> {o}</div>)}
                        </div>
                      ) : f.type === 'checkbox' ? (
                        <div className="space-y-1 text-xs text-[#525651]">
                          {f.options.map((o) => <div key={o} className="flex items-center gap-2"><input type="checkbox" disabled /> {o}</div>)}
                        </div>
                      ) : f.type === 'boolean' ? (
                        <div className="flex items-center gap-2 text-xs text-[#525651]"><input type="checkbox" disabled /> Yes, I confirm</div>
                      ) : (
                        <input disabled type={f.type} placeholder={f.placeholder} className={`${inputCls} opacity-75`} />
                      )}
                    </FormField>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB: Registrations & Responses */}
      {tab === 'Registrations' && (
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#ECEAE3] flex flex-wrap justify-between items-center gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#163A2F]">Registrations ({regs.length})</h3>
              <p className="text-xs text-[#686B64]">Includes all custom form answers submitted by students.</p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => setExportOpen(true)}>
              <Download className="h-3.5 w-3.5" /> Export Excel / CSV / PDF
            </Button>
          </div>
          {regs.length === 0 ? (
            <div className="p-8"><EmptyState title="No registrations yet" description="Student responses appear here immediately upon registration." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#FAF9F5] border-b border-[#ECEAE3] text-[11px] uppercase tracking-wider text-[#686B64]">
                  <tr>
                    <th className="py-3 px-4 text-left">Code</th>
                    <th className="py-3 px-4 text-left">Student</th>
                    <th className="py-3 px-4 text-left">Status</th>
                    {fields.slice(0, 3).map((f) => (
                      <th key={f.id} className="py-3 px-4 text-left">{f.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEAE3]">
                  {regs.map((r) => {
                    const p = typeof r.participantId === 'object' ? r.participantId : null;
                    const ansMap = new Map((r.formResponses || []).map((x) => [x.fieldId, x.value]));
                    return (
                      <tr key={r._id} className="hover:bg-[#FAF9F5]">
                        <td className="py-3 px-4 font-mono text-xs text-[#525651]">{r.registrationCode}</td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#163A2F]">{p?.name}</div>
                          <div className="text-xs text-[#686B64]">{p?.rollNumber} &bull; {p?.email}</div>
                        </td>
                        <td className="py-3 px-4"><Badge status={r.status} /></td>
                        {fields.slice(0, 3).map((f) => {
                          const v = ansMap.get(f.id);
                          return (
                            <td key={f.id} className="py-3 px-4 text-xs text-[#3D423E]">
                              {Array.isArray(v) ? v.join(', ') : v === true ? 'Yes' : v !== undefined ? String(v) : '—'}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* TAB: Announcements */}
      {tab === 'Announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 p-6 h-fit">
            <h3 className="font-display text-lg font-semibold text-[#163A2F] mb-3 inline-flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-[#BF5333]" /> Post Update
            </h3>
            <form onSubmit={postAnnouncement} className="space-y-3">
              <FormField label="Headline" required>
                <input required value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="e.g. Venue shifted to CB-204" className={inputCls} />
              </FormField>
              <FormField label="Message" required>
                <textarea required rows={3} value={annBody} onChange={(e) => setAnnBody(e.target.value)} placeholder="All registered students will be notified..." className={inputCls} />
              </FormField>
              <Button type="submit" className="w-full" loading={busy}>Broadcast Update</Button>
            </form>
          </Card>
          <div className="lg:col-span-7 space-y-3">
            {(event.announcements || []).length === 0 ? (
              <EmptyState title="No announcements yet" description="Updates posted here appear on the event page and notify registrants." />
            ) : (
              (event.announcements || []).map((a, idx) => (
                <Card key={a._id || idx} className="p-5 space-y-1">
                  <div className="flex justify-between items-start gap-2">
                    <div className="font-semibold text-[#163A2F]">{a.title}</div>
                    <span className="text-[11px] text-[#686B64] whitespace-nowrap">{formatDateTime(a.createdAt)}</span>
                  </div>
                  <p className="text-sm text-[#525651]">{a.body}</p>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {/* Multi-Format Export Modal */}
      <Modal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export Event Registrations"
        description="Choose file format, status filter, and exact columns to include."
      >
        <div className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-[#2E3330] mb-2">File Format</label>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { key: 'xlsx' as const, label: 'Excel (.xlsx)', icon: <FileSpreadsheet className="h-4 w-4" /> },
                { key: 'csv' as const, label: 'CSV (.csv)', icon: <Download className="h-4 w-4" /> },
                { key: 'pdf' as const, label: 'PDF (.pdf)', icon: <FileText className="h-4 w-4" /> },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setExportFormat(opt.key)}
                  className={`flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl border text-xs font-semibold transition ${
                    exportFormat === opt.key
                      ? 'bg-[#163A2F] text-white border-[#163A2F]'
                      : 'bg-white text-[#3D423E] border-[#DFDDD3] hover:border-[#163A2F]'
                  }`}
                >
                  {opt.icon}
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <FormField label="Status Filter">
            <select value={exportStatus} onChange={(e) => setExportStatus(e.target.value)} className={inputCls}>
              <option value="all">All Registrations</option>
              <option value="confirmed">Confirmed Only</option>
              <option value="waitlisted">Waitlisted Only</option>
              <option value="attended">Attended Only</option>
              <option value="cancelled">Cancelled Only</option>
            </select>
          </FormField>

          <div>
            <label className="block text-xs font-semibold text-[#2E3330] mb-2">Columns to Include</label>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-3 rounded-xl bg-[#FAF9F5] border border-[#ECEAE3] text-xs">
              {[
                ...BUILTIN_EXPORT_COLS,
                ...fields.map((f) => ({ key: `form:${f.id}`, label: `Form: ${f.label}` })),
              ].map((col) => {
                const checked = exportCols.includes(col.key);
                return (
                  <label key={col.key} className="flex items-center gap-2 cursor-pointer text-[#3D423E]">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setExportCols(checked ? exportCols.filter((c) => c !== col.key) : [...exportCols, col.key])
                      }
                    />
                    <span className="truncate">{col.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setExportOpen(false)}>Cancel</Button>
            <Button loading={busy} disabled={exportCols.length === 0} onClick={() => void runExport()}>
              Download {exportFormat.toUpperCase()}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
