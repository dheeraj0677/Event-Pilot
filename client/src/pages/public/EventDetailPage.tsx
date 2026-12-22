import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Megaphone,
  ShieldAlert,
  Trophy,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDate, formatDateTime, getBannerClass } from '../../lib/format';
import { Category, Club, EventItem, FormField as CustomField, Team } from '../../types';
import { Badge, Button, Card, ErrorState, FormField, inputCls, Modal, PageSkeleton } from '../../components/ui';
import { DemoBadge } from '../../components/common/Shared';

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, refreshMe } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Custom registration form modal
  const [formOpen, setFormOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});

  // Team modal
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

  const isSaved = Boolean(event && user?.savedEventIds?.includes(event._id));

  const toggleSave = async () => {
    if (!event) return;
    if (!user) return navigate('/login', { state: { from: `/events/${id}` } });
    try {
      const res = await api.post(`/events/${event._id}/save`);
      await refreshMe();
      toast.success(res.data.data.saved ? 'Event saved to your shortlist!' : 'Removed from saved events.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const submitRegistration = async (teamId?: string) => {
    if (!event) return;
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = { formResponses: answers };
      if (teamId) payload.teamId = teamId;
      const res = await api.post(`/events/${event._id}/registrations`, payload);
      toast.success(res.data?.data?.message || 'Registration submitted!');
      setFormOpen(false);
      setTeamModalOpen(false);
      await loadEvent();
      navigate('/student/registrations');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterClick = () => {
    if (!user) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }
    if (event?.participationType === 'team') {
      void loadMyTeams();
      setTeamModalOpen(true);
      return;
    }
    if ((event?.registrationFormFields?.length || 0) > 0) {
      setFormOpen(true);
      return;
    }
    void submitRegistration();
  };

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

  const handleCreateTeam = async () => {
    if (!newTeamName.trim() || !event) return;
    setSubmitting(true);
    try {
      const res = await api.post(`/events/${event._id}/teams`, { name: newTeamName.trim() });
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
      toast.success('Joined team!');
      setInviteCode('');
      await loadMyTeams();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const renderDynamicFields = (fields: CustomField[]) => (
    <div className="space-y-4">
      {fields.map((f) => (
        <FormField key={f.id} label={f.label} required={f.required} hint={f.helperText}>
          {f.type === 'textarea' ? (
            <textarea
              required={f.required}
              rows={3}
              placeholder={f.placeholder}
              value={String(answers[f.id] || '')}
              onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })}
              className={inputCls}
            />
          ) : f.type === 'select' ? (
            <select
              required={f.required}
              value={String(answers[f.id] || '')}
              onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })}
              className={inputCls}
            >
              <option value="">Select an option...</option>
              {f.options.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          ) : f.type === 'radio' ? (
            <div className="space-y-1.5 pt-0.5">
              {f.options.map((opt) => (
                <label key={opt} className="flex items-center gap-2 text-sm text-[#3D423E] cursor-pointer">
                  <input
                    type="radio"
                    name={f.id}
                    required={f.required}
                    checked={answers[f.id] === opt}
                    onChange={() => setAnswers({ ...answers, [f.id]: opt })}
                  />
                  {opt}
                </label>
              ))}
            </div>
          ) : f.type === 'checkbox' ? (
            <div className="space-y-1.5 pt-0.5">
              {f.options.map((opt) => {
                const current = Array.isArray(answers[f.id]) ? (answers[f.id] as string[]) : [];
                const checked = current.includes(opt);
                return (
                  <label key={opt} className="flex items-center gap-2 text-sm text-[#3D423E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setAnswers({
                          ...answers,
                          [f.id]: checked ? current.filter((x) => x !== opt) : [...current, opt],
                        })
                      }
                    />
                    {opt}
                  </label>
                );
              })}
            </div>
          ) : f.type === 'boolean' ? (
            <label className="flex items-center gap-2 text-sm text-[#3D423E] cursor-pointer">
              <input
                type="checkbox"
                required={f.required}
                checked={Boolean(answers[f.id])}
                onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.checked })}
              />
              Yes, I confirm
            </label>
          ) : (
            <input
              type={f.type === 'phone' ? 'tel' : f.type}
              required={f.required}
              placeholder={f.placeholder}
              value={String(answers[f.id] ?? '')}
              onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })}
              className={inputCls}
            />
          )}
        </FormField>
      ))}
    </div>
  );

  if (loading) return <div className="max-w-5xl mx-auto px-4 py-10"><PageSkeleton /></div>;
  if (error || !event) return <div className="max-w-5xl mx-auto px-4 py-10"><ErrorState message={error || 'Event not found'} onRetry={loadEvent} /></div>;

  const cat = typeof event.categoryId === 'object' ? (event.categoryId as Category) : null;
  const club = typeof event.clubId === 'object' && event.clubId ? (event.clubId as Club) : null;
  const pct = event.maxCapacity > 0 ? Math.min(100, Math.round((event.reservedSeats / event.maxCapacity) * 100)) : 0;
  const canRegister = ['registration_open', 'full'].includes(event.status);
  const isWaitlist = event.status === 'full' || event.availableSeats <= 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between gap-3 mb-5">
        <Link to="/events" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#686B64] hover:text-[#163A2F]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Campus Events
        </Link>
        {(!user || user.role === 'student') && (
          <Button variant="outline" size="sm" onClick={() => void toggleSave()}>
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-[#BF5333] text-[#BF5333]' : ''}`} />
            {isSaved ? 'Saved' : 'Save Event'}
          </Button>
        )}
      </div>

      {/* Editorial Cover */}
      <div className={`rounded-2xl overflow-hidden text-white relative p-8 sm:p-10 shadow-sm ${getBannerClass(cat?.colorToken)}`}>
        {event.posterEndpoint && (
          <>
            <img src={event.posterEndpoint} alt={event.title} className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#102B22]/90 via-[#102B22]/55 to-transparent" />
          </>
        )}
        <div className="relative space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/90 text-[#163A2F]">
              {cat?.name || 'Event'}
            </span>
            <Badge status={event.status} />
            {event.isDemoData && <DemoBadge compact />}
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-semibold leading-tight">{event.title}</h1>
          {club && (
            <Link to={`/clubs/${club.slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E8EFEA] hover:underline">
              <BadgeCheck className="h-4 w-4 text-[#A7D3BE]" />
              Hosted by {club.name}
            </Link>
          )}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#DCE6E0] pt-1">
            <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4" /> {formatDate(event.eventDate)}</span>
            <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" /> {event.startTime} – {event.endTime}</span>
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {event.venue}</span>
          </div>
        </div>
      </div>

      {event.status === 'cancelled' && event.statusReason && (
        <div className="mt-5 rounded-xl bg-[#FDF3F0] border border-[#F1C1B1] p-4 flex items-start gap-3 text-sm text-[#9B2C1B]">
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
          <div><div className="font-semibold">Event Cancelled</div><div className="text-xs mt-0.5">{event.statusReason}</div></div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
            <h2 className="font-display text-xl font-semibold text-[#163A2F] mb-3">About this Event</h2>
            <p className="text-sm text-[#3D423E] whitespace-pre-line leading-relaxed">{event.description}</p>
          </Card>

          {(event.announcements || []).length > 0 && (
            <Card className="p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#163A2F] inline-flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-[#BF5333]" /> Updates &amp; Announcements
              </h2>
              <div className="space-y-3">
                {event.announcements!.map((a, idx) => (
                  <div key={a._id || idx} className="rounded-lg bg-[#FAF9F5] border border-[#ECEAE3] p-4">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-sm font-semibold text-[#163A2F]">{a.title}</span>
                      <span className="text-[11px] text-[#686B64] whitespace-nowrap">{formatDateTime(a.createdAt)}</span>
                    </div>
                    <p className="text-xs text-[#525651] mt-1">{a.body}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className="p-6 space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#686B64] mb-1.5">Eligibility</h3>
              <p className="text-sm text-[#3D423E]">{event.eligibility}</p>
            </div>
            {event.rules && (
              <div className="pt-4 border-t border-[#ECEAE3]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#686B64] mb-1.5">Rules &amp; Guidelines</h3>
                <p className="text-sm text-[#3D423E] whitespace-pre-line leading-relaxed">{event.rules}</p>
              </div>
            )}
          </Card>

          {event.resultsPublished && (
            <Card className="p-5 bg-[#163A2F] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Trophy className="h-6 w-6 text-[#E8D09E]" />
                <div>
                  <div className="font-display text-lg font-semibold">Official Results Published</div>
                  <div className="text-xs text-[#BDD0C4]">View rankings and download certificates.</div>
                </div>
              </div>
              <Link to={`/events/${event.slug}/leaderboard`}>
                <Button variant="secondary" size="sm">View Leaderboard</Button>
              </Link>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="p-6 space-y-5 sticky top-24">
            <div>
              <div className="flex items-center justify-between text-xs text-[#686B64] mb-1.5">
                <span>Seat Allocation</span>
                <span className="font-semibold text-[#163A2F] tabular-nums">{event.reservedSeats} / {event.maxCapacity} {event.capacityUnit === 'TEAM' ? 'teams' : 'seats'}</span>
              </div>
              <div className="h-2 rounded-full bg-[#ECEAE3] overflow-hidden">
                <div className={`h-full rounded-full ${pct >= 100 ? 'bg-[#A87214]' : 'bg-[#163A2F]'}`} style={{ width: `${pct}%` }} />
              </div>
              <div className="flex justify-between text-[11px] text-[#686B64] mt-1.5 tabular-nums">
                <span>{event.confirmedSeats} confirmed</span>
                <span>{event.heldSeats > 0 ? `${event.heldSeats} held` : `${event.availableSeats} open`}</span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-[#525651] border-t border-[#ECEAE3] pt-4">
              <div className="flex justify-between"><span>Format</span><strong className="text-[#163A2F] inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {event.participationType === 'team' ? `Team (${event.minTeamSize}–${event.maxTeamSize})` : 'Individual'}</strong></div>
              <div className="flex justify-between"><span>Registration Form</span><strong className="text-[#163A2F]">{event.registrationFormFields?.length || 0} question(s)</strong></div>
              <div className="flex justify-between"><span>Fee (Info Only)</span><strong className="text-[#163A2F]">{event.informationalFee > 0 ? `₹${event.informationalFee}` : 'Free'}</strong></div>
              <div className="flex justify-between"><span>Closes</span><strong className="text-[#163A2F]">{formatDateTime(event.regClosesAt)}</strong></div>
            </div>

            {canRegister ? (
              user && user.role !== 'student' ? (
                <div className="rounded-lg bg-[#FAF9F5] border border-[#DFDDD3] p-3 text-xs text-[#686B64] text-center">
                  Sign in with a <strong>Student</strong> account to register.
                </div>
              ) : (
                <Button className="w-full" size="lg" variant={isWaitlist ? 'secondary' : 'primary'} loading={submitting} onClick={handleRegisterClick}>
                  {isWaitlist ? 'Join Waitlist' : 'Register Now'}
                </Button>
              )
            ) : (
              <div className="rounded-lg bg-[#ECEAE3] px-3 py-2.5 text-center text-xs font-medium text-[#525651]">
                Registration is {event.status.replace('_', ' ')}.
              </div>
            )}

            <p className="text-[11px] text-[#686B64] flex items-start gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#1F5E48] shrink-0 mt-0.5" />
              Confirmed registrations receive a unique QR entry pass immediately.
            </p>
          </Card>
        </div>
      </div>

      {/* Custom Registration Form Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={`Register for ${event.title}`}
        description={`Please complete the form requested by ${club?.name || 'the event club'}.`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitRegistration();
          }}
          className="space-y-5"
        >
          {renderDynamicFields(event.registrationFormFields || [])}
          <div className="flex justify-end gap-2 pt-3 border-t border-[#ECEAE3]">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button type="submit" loading={submitting}>Submit Registration</Button>
          </div>
        </form>
      </Modal>

      {/* Team Registration Modal */}
      <Modal
        open={teamModalOpen}
        onClose={() => setTeamModalOpen(false)}
        title={`Team Registration — ${event.title}`}
        description={`Required team size: ${event.minTeamSize}–${event.maxTeamSize} members.`}
      >
        <div className="space-y-5">
          {myTeams.length > 0 && (
            <div className="space-y-3">
              {myTeams.map((t) => (
                <label key={t._id} className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer ${selectedTeamId === t._id ? 'border-[#163A2F] bg-[#F3F7F4]' : 'border-[#DFDDD3]'}`}>
                  <div className="flex items-center gap-2.5">
                    <input type="radio" name="team" checked={selectedTeamId === t._id} onChange={() => setSelectedTeamId(t._id)} />
                    <div>
                      <div className="text-sm font-semibold text-[#163A2F]">{t.name}</div>
                      <div className="text-xs text-[#686B64]">Code: <code className="font-mono font-bold text-[#BF5333]">{t.inviteCode}</code> &bull; {t.members?.length || 0}/{t.maxSize}</div>
                    </div>
                  </div>
                  <Badge status={t.status === 'registered' ? 'confirmed' : 'pending'}>{t.status}</Badge>
                </label>
              ))}
              {(event.registrationFormFields || []).length > 0 && (
                <div className="pt-3 border-t border-[#ECEAE3]">
                  {renderDynamicFields(event.registrationFormFields!)}
                </div>
              )}
              <Button className="w-full" loading={submitting} onClick={() => void submitRegistration(selectedTeamId)}>
                Submit Team Registration
              </Button>
            </div>
          )}

          <div className="border-t border-[#ECEAE3] pt-4 space-y-3">
            <FormField label="Create a New Team">
              <div className="flex gap-2">
                <input value={newTeamName} onChange={(e) => setNewTeamName(e.target.value)} placeholder="e.g. Byte Builders" className={inputCls} />
                <Button variant="outline" loading={submitting} onClick={handleCreateTeam}>Create</Button>
              </div>
            </FormField>
            <FormField label="Join Existing Team via Invite Code" hint="Demo code: HACK2027">
              <div className="flex gap-2">
                <input value={inviteCode} onChange={(e) => setInviteCode(e.target.value.toUpperCase())} placeholder="HACK2027" className={`${inputCls} font-mono uppercase`} />
                <Button variant="outline" loading={submitting} onClick={handleJoinTeam}>Join</Button>
              </div>
            </FormField>
          </div>
        </div>
      </Modal>
    </div>
  );
}
