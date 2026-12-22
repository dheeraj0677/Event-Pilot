import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  ClipboardList,
  QrCode,
  Search,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDate, formatDateTime } from '../../lib/format';
import { AttendanceRecord, VolunteerAssignment } from '../../types';
import { Badge, Button, Card, EmptyState, ErrorState, inputCls, PageHeader, PageSkeleton, StatCard } from '../../components/ui';

export function VolunteerDashboard() {
  const [assignments, setAssignments] = useState<VolunteerAssignment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/volunteer/assignments')
      .then((res) => setAssignments(res.data.data || []))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;

  const active = assignments.filter((a) => ['assigned', 'in_progress'].includes(a.taskStatus));
  const scannerEnabled = active.filter((a) => a.canScanQR).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Volunteer Operations Hub"
        subtitle="Manage your assigned event shifts and perform authorized QR pass check-ins."
        actions={
          <Link to="/volunteer/scanner">
            <Button size="sm" variant="secondary">
              <QrCode className="h-4 w-4" /> Open QR Scanner
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Assigned Events" value={assignments.length} icon={<ClipboardList className="h-4 w-4" />} accent="navy" />
        <StatCard label="Active Shifts" value={active.length} icon={<CheckCircle2 className="h-4 w-4" />} accent="teal" />
        <StatCard label="QR Check-In Enabled" value={scannerEnabled} icon={<QrCode className="h-4 w-4" />} accent="burgundy" />
      </div>

      <div className="space-y-3">
        <h2 className="font-display font-bold text-navy-900">Your Upcoming Duties</h2>
        {assignments.length === 0 ? (
          <EmptyState title="No assignments yet" description="Event organizers will assign check-in desks and shifts to your account." />
        ) : (
          assignments.map((a) => (
            <Card key={a._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display font-bold text-navy-900">{a.eventId?.title}</span>
                  <Badge status={a.taskStatus} />
                  {a.canScanQR && <Badge status="confirmed">QR Scanner Enabled</Badge>}
                </div>
                <div className="text-xs text-slate-600">
                  {a.roleTitle} &bull; Station: <strong>{a.dutyStation}</strong> &bull; Shift: {a.shiftStart}–{a.shiftEnd}
                </div>
                <div className="text-xs text-slate-500">{formatDate(a.eventId?.eventDate)} &bull; {a.eventId?.venue}</div>
              </div>
              {a.canScanQR && (
                <Link to={`/volunteer/scanner?eventId=${a.eventId?._id}`}>
                  <Button size="sm">Launch Scanner</Button>
                </Link>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

export function VolunteerDutiesPage() {
  const [assignments, setAssignments] = useState<VolunteerAssignment[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/volunteer/assignments');
      setAssignments(res.data.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const updateStatus = async (id: string, taskStatus: 'in_progress' | 'completed') => {
    try {
      await api.patch(`/volunteer/assignments/${id}/status`, { taskStatus });
      toast.success(`Task marked as ${taskStatus.replace('_', ' ')}.`);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader title="Assigned Duties" subtitle="Track shift stations, timings, and task completion." />
      {assignments.length === 0 ? (
        <EmptyState title="No duties assigned" description="Check back once organizers allocate shifts." />
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => (
            <Card key={a._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display font-bold text-navy-900">{a.eventId?.title}</span>
                  <Badge status={a.taskStatus} />
                </div>
                <div className="text-sm font-medium text-burgundy-700">{a.roleTitle}</div>
                <div className="text-xs text-slate-600">
                  Station: <strong>{a.dutyStation}</strong> &bull; {a.shiftStart}–{a.shiftEnd} &bull; {formatDate(a.eventId?.eventDate)}
                </div>
                {a.notes && <p className="text-xs text-slate-500 pt-1">{a.notes}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {a.taskStatus === 'assigned' && (
                  <Button size="sm" variant="outline" onClick={() => void updateStatus(a._id, 'in_progress')}>
                    Start Shift
                  </Button>
                )}
                {a.taskStatus === 'in_progress' && (
                  <Button size="sm" variant="success" onClick={() => void updateStatus(a._id, 'completed')}>
                    Mark Completed
                  </Button>
                )}
                {a.canScanQR && ['assigned', 'in_progress'].includes(a.taskStatus) && (
                  <Link to={`/volunteer/scanner?eventId=${a.eventId?._id}`}>
                    <Button size="sm">Scan QR</Button>
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

interface ScanOutcome {
  kind: 'valid' | 'duplicate' | 'invalid';
  title: string;
  message: string;
  participantName?: string;
  registrationCode?: string;
  teamName?: string;
  timestamp?: string;
}

export function CheckInScannerPage() {
  const [assignments, setAssignments] = useState<VolunteerAssignment[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualToken, setManualToken] = useState('');
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);
  const [busy, setBusy] = useState(false);

  // Manual search fallback
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<
    Array<{
      registrationId: string;
      registrationCode: string;
      status: string;
      participant: { name: string; email: string; rollNumber?: string };
      team?: { name: string } | null;
    }>
  >([]);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScanRef = useRef<{ token: string; at: number }>({ token: '', at: 0 });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramEv = params.get('eventId');
    api
      .get('/volunteer/assignments')
      .then((res) => {
        const list = ((res.data.data || []) as VolunteerAssignment[]).filter((a) => a.canScanQR);
        setAssignments(list);
        if (paramEv && list.some((a) => a.eventId?._id === paramEv)) {
          setSelectedEventId(paramEv);
        } else if (list.length > 0) {
          setSelectedEventId(String(list[0].eventId?._id));
        }
      })
      .catch((err) => toast.error(getApiErrorMessage(err)));

    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, []);

  const verifyToken = async (token: string) => {
    if (!selectedEventId) return toast.error('Select an assigned event first.');
    const now = Date.now();
    if (lastScanRef.current.token === token && now - lastScanRef.current.at < 2500) return;
    lastScanRef.current = { token, at: now };

    setBusy(true);
    try {
      const res = await api.post('/attendance/scan', { eventId: selectedEventId, token });
      const info = res.data.data.participantInfo;
      setOutcome({
        kind: 'valid',
        title: 'Valid Pass — Checked In',
        message: 'Attendance verified and saved atomically.',
        participantName: info?.participant?.name,
        registrationCode: info?.registrationCode,
        teamName: info?.team?.name,
        timestamp: res.data.data.record?.checkedInAt,
      });
      toast.success(`Checked in ${info?.team?.name || info?.participant?.name || 'participant'}!`);
    } catch (err: unknown) {
      const ax = err as { response?: { status?: number; data?: { error?: { code?: string; message?: string; details?: { checkedInAt?: string; participantInfo?: { participant?: { name?: string }; registrationCode?: string } } } } } };
      const code = ax.response?.data?.error?.code;
      const msg = getApiErrorMessage(err);
      if (code === 'ALREADY_CHECKED_IN') {
        setOutcome({
          kind: 'duplicate',
          title: 'Already Checked In',
          message: msg,
          participantName: ax.response?.data?.error?.details?.participantInfo?.participant?.name,
          registrationCode: ax.response?.data?.error?.details?.participantInfo?.registrationCode,
          timestamp: ax.response?.data?.error?.details?.checkedInAt,
        });
      } else {
        setOutcome({
          kind: 'invalid',
          title: code === 'WRONG_EVENT' ? 'Wrong Event Pass' : 'Invalid / Revoked Pass',
          message: msg,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const toggleCamera = async () => {
    setCameraError('');
    if (scanning && scannerRef.current) {
      await scannerRef.current.stop().catch(() => {});
      scannerRef.current = null;
      setScanning(false);
      return;
    }
    try {
      const scanner = new Html5Qrcode('ep-qr-reader');
      scannerRef.current = scanner;
      setScanning(true);
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          void verifyToken(decodedText);
        },
        () => {}
      );
    } catch (err) {
      setScanning(false);
      scannerRef.current = null;
      setCameraError(
        `Camera unavailable (${(err as Error).message || 'permission denied'}). Use the manual token or participant search fallback below.`
      );
    }
  };

  const runSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId) return;
    try {
      const res = await api.get(`/events/${selectedEventId}/attendance/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchResults(res.data.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const checkInManual = async (regId: string) => {
    setBusy(true);
    try {
      const res = await api.post(`/events/${selectedEventId}/attendance/manual`, {
        registrationId: regId,
        note: 'Manual fallback check-in via desk search',
      });
      const info = res.data.data.participantInfo;
      setOutcome({
        kind: 'valid',
        title: 'Manual Check-In Successful',
        message: 'Participant verified and recorded via manual fallback.',
        participantName: info?.participant?.name,
        registrationCode: info?.registrationCode,
        timestamp: res.data.data.record?.checkedInAt,
      });
      setSearchResults((prev) => prev.map((p) => (p.registrationId === regId ? { ...p, status: 'attended' } : p)));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title="QR Check-In Scanner"
        subtitle="Scan participant passes using your device camera or use the manual search fallback."
      />

      {assignments.length === 0 ? (
        <EmptyState
          title="No scanner-enabled events assigned"
          description="Ask the event organizer to assign you with QR scanner permission enabled."
        />
      ) : (
        <>
          <Card className="p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <div className="flex-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Active Event
              </label>
              <select
                value={selectedEventId}
                onChange={(e) => {
                  setSelectedEventId(e.target.value);
                  setOutcome(null);
                  setSearchResults([]);
                }}
                className={inputCls}
              >
                {assignments.map((a) => (
                  <option key={a._id} value={a.eventId?._id}>
                    {a.eventId?.title} — {a.dutyStation}
                  </option>
                ))}
              </select>
            </div>
            <Button
              variant={scanning ? 'danger' : 'primary'}
              onClick={() => void toggleCamera()}
              className="sm:mt-5"
            >
              {scanning ? (
                <>
                  <CameraOff className="h-4 w-4" /> Stop Camera
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4" /> Start Camera Scan
                </>
              )}
            </Button>
          </Card>

          {/* Status Feedback Banner */}
          {outcome && (
            <div
              className={`rounded-xl border p-5 flex items-start gap-3.5 ${
                outcome.kind === 'valid'
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                  : outcome.kind === 'duplicate'
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                  : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
              }`}
            >
              {outcome.kind === 'valid' ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
              ) : outcome.kind === 'duplicate' ? (
                <AlertTriangle className="h-6 w-6 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="h-6 w-6 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div className="font-display font-bold text-base">{outcome.title}</div>
                <p className="text-xs">{outcome.message}</p>
                {outcome.participantName && (
                  <div className="text-xs font-semibold pt-1">
                    {outcome.participantName}
                    {outcome.teamName ? ` (Team: ${outcome.teamName})` : ''} &bull;{' '}
                    <span className="font-mono">{outcome.registrationCode}</span>
                  </div>
                )}
                {outcome.timestamp && (
                  <div className="text-[11px] opacity-80">Recorded: {formatDateTime(outcome.timestamp)}</div>
                )}
              </div>
            </div>
          )}

          {/* Camera Container */}
          <Card className="p-5 space-y-3">
            <div id="ep-qr-reader" className={`w-full max-w-sm mx-auto rounded-xl overflow-hidden ${scanning ? 'min-h-[260px] bg-black' : ''}`} />
            {!scanning && (
              <div className="py-6 text-center text-xs text-slate-500">
                Click <strong>Start Camera Scan</strong> to verify passes live with your webcam or mobile camera.
              </div>
            )}
            {cameraError && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 p-3 text-xs text-amber-200">{cameraError}</div>
            )}
          </Card>

          {/* Fallback Token Input & Manual Participant Search */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Card className="p-5 space-y-3">
              <h3 className="font-display font-bold text-sm text-navy-900">Verify Opaque Token Manually</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void verifyToken(manualToken);
                }}
                className="flex gap-2"
              >
                <input
                  value={manualToken}
                  onChange={(e) => setManualToken(e.target.value)}
                  placeholder="ep1.xxxxxxxx..."
                  className={`${inputCls} font-mono text-xs`}
                />
                <Button type="submit" size="sm" loading={busy}>
                  Verify
                </Button>
              </form>
            </Card>

            <Card className="p-5 space-y-3">
              <h3 className="font-display font-bold text-sm text-navy-900">Manual Participant Search</h3>
              <form onSubmit={runSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Name, roll no, or code..."
                    className={`${inputCls} pl-8 text-xs`}
                  />
                </div>
                <Button type="submit" size="sm" variant="outline">
                  Search
                </Button>
              </form>
              {searchResults.length > 0 && (
                <div className="divide-y divide-white/[0.07] max-h-60 overflow-y-auto pt-1">
                  {searchResults.map((p) => (
                    <div key={p.registrationId} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold text-navy-900 truncate">
                          {p.team?.name || p.participant?.name}
                        </div>
                        <div className="text-slate-500 font-mono text-[11px]">
                          {p.registrationCode} &bull; {p.participant?.rollNumber}
                        </div>
                      </div>
                      {p.status === 'attended' ? (
                        <Badge status="attended">Checked In</Badge>
                      ) : (
                        <Button size="sm" variant="success" loading={busy} onClick={() => void checkInManual(p.registrationId)}>
                          Check In
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

export function CheckInActivityPage() {
  const [assignments, setAssignments] = useState<VolunteerAssignment[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<{ totalEligible: number; attended: number; attendanceRate: number } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/volunteer/assignments').then((res) => {
      const list = (res.data.data || []) as VolunteerAssignment[];
      setAssignments(list);
      if (list[0]?.eventId?._id) setSelectedEventId(String(list[0].eventId._id));
    });
  }, []);

  useEffect(() => {
    if (!selectedEventId) return;
    setError('');
    api
      .get(`/events/${selectedEventId}/attendance`)
      .then((res) => {
        setRecords(res.data.data.records || []);
        setSummary(res.data.data.summary);
      })
      .catch((err) => setError(getApiErrorMessage(err)));
  }, [selectedEventId]);

  return (
    <div className="space-y-6">
      <PageHeader title="Check-In Activity Log" subtitle="Recent verified attendance records for your assigned events." />
      {assignments.length > 0 && (
        <select value={selectedEventId} onChange={(e) => setSelectedEventId(e.target.value)} className={`${inputCls} max-w-md`}>
          {assignments.map((a) => (
            <option key={a._id} value={a.eventId?._id}>{a.eventId?.title}</option>
          ))}
        </select>
      )}
      {error && <ErrorState message={error} />}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard label="Eligible Confirmed" value={summary.totalEligible} accent="navy" />
          <StatCard label="Checked In" value={summary.attended} accent="teal" />
          <StatCard label="Attendance Rate" value={`${summary.attendanceRate}%`} accent="burgundy" />
        </div>
      )}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-900/80 border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-3 px-4 text-left">Participant</th>
                <th className="py-3 px-4 text-left">Code</th>
                <th className="py-3 px-4 text-left">Method</th>
                <th className="py-3 px-4 text-left">Status</th>
                <th className="py-3 px-4 text-left">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {records.map((rec) => {
                const p = typeof rec.registrationId?.participantId === 'object' ? rec.registrationId.participantId : null;
                return (
                  <tr key={rec._id}>
                    <td className="py-3 px-4 font-medium text-navy-900">{p?.name || 'Participant'}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">{rec.registrationId?.registrationCode}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{rec.method.replace('_', ' ')}</td>
                    <td className="py-3 px-4"><Badge status={rec.status} /></td>
                    <td className="py-3 px-4 text-xs text-slate-500 tabular-nums">{formatDateTime(rec.checkedInAt)}</td>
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
