import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, CheckCircle2, Gavel, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDate, formatDateTime } from '../../lib/format';
import { Evaluation, EvaluationCriterion, JudgeAssignment, Registration } from '../../types';
import { Badge, Button, Card, EmptyState, ErrorState, FormField, inputCls, PageHeader, PageSkeleton, StatCard } from '../../components/ui';

export function JudgeDashboard() {
  const [assignments, setAssignments] = useState<JudgeAssignment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/judge/assignments')
      .then((res) => setAssignments(res.data.data || []))
      .catch((err) => toast.error(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;

  const submittedTotal = assignments.reduce((s, a) => s + (a.submittedCount || 0), 0);
  const draftTotal = assignments.reduce((s, a) => s + (a.draftCount || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Judge Evaluation Portal" subtitle="Access assigned events, rubric criteria, and score participants transparently." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Assigned Events" value={assignments.length} icon={<Gavel className="h-4 w-4" />} accent="navy" />
        <StatCard label="Submitted Scores" value={submittedTotal} icon={<CheckCircle2 className="h-4 w-4" />} accent="teal" />
        <StatCard label="Drafts / Reopened" value={draftTotal} icon={<Award className="h-4 w-4" />} accent="amber" />
      </div>

      <div className="space-y-3">
        <h2 className="font-display font-bold text-navy-900">Your Judging Panels</h2>
        {assignments.length === 0 ? (
          <EmptyState title="No events assigned yet" description="Event organizers will invite you to judging panels here." />
        ) : (
          assignments.map((a) => (
            <Card key={a._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display font-bold text-navy-900">{a.eventId?.title}</span>
                  <Badge status={a.status} />
                  {a.eventId?.resultsPublished && <Badge status="completed">Results Published</Badge>}
                </div>
                <div className="text-xs text-slate-500">
                  {formatDate(a.eventId?.eventDate)} &bull; Submitted: <strong>{a.submittedCount || 0}</strong> &bull; Drafts: <strong>{a.draftCount || 0}</strong>
                </div>
              </div>
              <Link to={`/judge/events/${a.eventId?._id}`}>
                <Button size="sm">Open Evaluation Sheet</Button>
              </Link>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

export function JudgeEventsPage() {
  const [assignments, setAssignments] = useState<JudgeAssignment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/judge/assignments')
      .then((res) => setAssignments(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  return (
    <div className="space-y-6">
      <PageHeader title="Assigned Events" subtitle="Select an event to evaluate allocated participants or teams." />
      {assignments.length === 0 ? (
        <EmptyState title="No judging assignments" description="You have not been assigned to any events." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {assignments.map((a) => (
            <Card key={a._id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display font-bold text-navy-900">{a.eventId?.title}</h3>
                <Badge status={a.status} />
              </div>
              <p className="text-xs text-slate-500">{formatDate(a.eventId?.eventDate)} &bull; {a.eventId?.venue}</p>
              <div className="flex items-center justify-between pt-2 border-t border-white/[0.08] text-xs">
                <span>Submitted: <strong>{a.submittedCount || 0}</strong></span>
                <Link to={`/judge/events/${a.eventId?._id}`}>
                  <Button size="sm">Evaluate Participants</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function EvaluationFormPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [criteria, setCriteria] = useState<EvaluationCriterion[]>([]);
  const [participants, setParticipants] = useState<Array<{ registration: Registration; evaluation: Evaluation | null }>>([]);
  const [selectedRegId, setSelectedRegId] = useState('');
  const [scores, setScores] = useState<Record<string, { score: string; comment: string }>>({});
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/judge/events/${eventId}/participants`);
      const crit = (res.data.data.criteria || []) as EvaluationCriterion[];
      const parts = (res.data.data.participants || []) as Array<{ registration: Registration; evaluation: Evaluation | null }>;
      setCriteria(crit);
      setParticipants(parts);
      const nextSel = selectedRegId && parts.some((p) => p.registration._id === selectedRegId) ? selectedRegId : parts[0]?.registration._id || '';
      setSelectedRegId(nextSel);
      hydrateForm(nextSel, crit, parts);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const hydrateForm = (
    regId: string,
    crit: EvaluationCriterion[],
    parts: Array<{ registration: Registration; evaluation: Evaluation | null }>
  ) => {
    const found = parts.find((p) => p.registration._id === regId);
    const next: Record<string, { score: string; comment: string }> = {};
    for (const c of crit) {
      const existing = found?.evaluation?.scores.find((s) => String(s.criterionId) === String(c._id));
      next[String(c._id)] = {
        score: existing !== undefined ? String(existing.score) : '',
        comment: existing?.comment || '',
      };
    }
    setScores(next);
    setFeedback(found?.evaluation?.overallFeedback || '');
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  const selectParticipant = (regId: string) => {
    setSelectedRegId(regId);
    hydrateForm(regId, criteria, participants);
  };

  const currentItem = participants.find((p) => p.registration._id === selectedRegId);
  const isLocked = currentItem?.evaluation?.status === 'submitted';
  const maxTotal = criteria.reduce((s, c) => s + c.maxMarks, 0);
  const liveTotal = criteria.reduce((s, c) => s + (Number(scores[String(c._id)]?.score) || 0), 0);

  const saveEvaluation = async (submit: boolean) => {
    if (!selectedRegId) return;
    setSaving(true);
    try {
      const payload = {
        scores: criteria
          .filter((c) => scores[String(c._id)]?.score !== '')
          .map((c) => ({
            criterionId: String(c._id),
            score: Number(scores[String(c._id)].score),
            comment: scores[String(c._id)].comment,
          })),
        overallFeedback: feedback,
        submit,
      };
      await api.put(`/judge/events/${eventId}/evaluations/${selectedRegId}`, payload);
      toast.success(submit ? 'Evaluation submitted and locked!' : 'Draft saved.');
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <Link to="/judge/events" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Assigned Events
      </Link>
      <PageHeader
        title="Evaluation Workspace"
        subtitle="Enter criterion-wise scores. Submitted evaluations are locked and require organizer reopen to revise."
      />

      {criteria.length === 0 ? (
        <EmptyState title="Criteria not configured" description="The organizer has not defined evaluation criteria yet." />
      ) : participants.length === 0 ? (
        <EmptyState title="No allocated participants" description="Eligible confirmed or attended participants will appear here." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Participant List */}
          <Card className="p-3 space-y-1 max-h-[600px] overflow-y-auto">
            {participants.map(({ registration, evaluation }) => {
              const p = typeof registration.participantId === 'object' ? registration.participantId : null;
              const name = registration.teamId?.name || p?.name || 'Participant';
              return (
                <button
                  key={registration._id}
                  onClick={() => selectParticipant(registration._id)}
                  className={`w-full text-left p-3 rounded-lg transition border ${
                    selectedRegId === registration._id
                      ? 'bg-navy-50 border-navy-300'
                      : 'border-transparent hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-navy-900 truncate">{name}</span>
                    {evaluation?.status === 'submitted' ? (
                      <Badge status="submitted">{evaluation.totalScore}/{maxTotal}</Badge>
                    ) : evaluation ? (
                      <Badge status={evaluation.status} />
                    ) : (
                      <Badge>Pending</Badge>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">{registration.registrationCode}</div>
                </button>
              );
            })}
          </Card>

          {/* Rubric Form */}
          <Card className="lg:col-span-2 p-6 space-y-5">
            {currentItem && (
              <>
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/[0.08]">
                  <div>
                    <h2 className="font-display font-bold text-lg text-navy-900">
                      {currentItem.registration.teamId?.name ||
                        (typeof currentItem.registration.participantId === 'object'
                          ? currentItem.registration.participantId.name
                          : 'Participant')}
                    </h2>
                    <div className="text-xs text-slate-500 font-mono">
                      {currentItem.registration.registrationCode}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] uppercase tracking-wider text-slate-500">Live Total</div>
                    <div className="text-2xl font-display font-bold text-navy-900 tabular-nums">
                      {liveTotal.toFixed(1)} <span className="text-sm text-slate-400">/ {maxTotal}</span>
                    </div>
                  </div>
                </div>

                {isLocked && (
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 px-3.5 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
                    <Lock className="h-4 w-4 shrink-0" />
                    Submitted on {formatDateTime(currentItem.evaluation?.submittedAt)}. Locked against edits; contact organizer to reopen.
                  </div>
                )}

                <div className="space-y-4">
                  {criteria.map((c) => {
                    const cid = String(c._id);
                    return (
                      <div key={cid} className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                        <div className="flex justify-between items-start gap-3">
                          <div>
                            <div className="font-semibold text-sm text-navy-900">{c.name}</div>
                            {c.description && <p className="text-xs text-slate-500">{c.description}</p>}
                          </div>
                          <span className="text-xs font-semibold text-burgundy-700 whitespace-nowrap tabular-nums">
                            Max: {c.maxMarks}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input
                            type="number"
                            min={0}
                            max={c.maxMarks}
                            step="0.5"
                            disabled={isLocked}
                            value={scores[cid]?.score ?? ''}
                            onChange={(e) =>
                              setScores({
                                ...scores,
                                [cid]: { ...(scores[cid] || { comment: '' }), score: e.target.value },
                              })
                            }
                            placeholder={`0 – ${c.maxMarks}`}
                            className={`${inputCls} tabular-nums`}
                          />
                          <input
                            disabled={isLocked}
                            value={scores[cid]?.comment ?? ''}
                            onChange={(e) =>
                              setScores({
                                ...scores,
                                [cid]: { ...(scores[cid] || { score: '' }), comment: e.target.value },
                              })
                            }
                            placeholder="Optional criterion note..."
                            className={`${inputCls} sm:col-span-2`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <FormField label="Overall Feedback">
                  <textarea
                    rows={3}
                    disabled={isLocked}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Constructive remarks for the participant/team..."
                    className={inputCls}
                  />
                </FormField>

                {!isLocked && (
                  <div className="flex justify-end gap-2.5 pt-2">
                    <Button variant="outline" loading={saving} onClick={() => void saveEvaluation(false)}>
                      Save Draft
                    </Button>
                    <Button loading={saving} onClick={() => void saveEvaluation(true)}>
                      Submit &amp; Lock Score
                    </Button>
                  </div>
                )}
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

export function ScoringHistoryPage() {
  const [items, setItems] = useState<Evaluation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/judge/evaluations/history')
      .then((res) => setItems(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader title="Scoring History" subtitle="Immutable audit trail of your submitted evaluations." />
      {items.length === 0 ? (
        <EmptyState title="No submitted evaluations" description="Completed evaluations appear here once locked." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/80 border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3 px-4 text-left">Event</th>
                  <th className="py-3 px-4 text-left">Participant / Team</th>
                  <th className="py-3 px-4 text-right">Score</th>
                  <th className="py-3 px-4 text-left">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {items.map((ev) => {
                  const evObj = typeof ev.eventId === 'object' ? ev.eventId : null;
                  const regObj = typeof ev.registrationId === 'object' ? ev.registrationId : null;
                  const p = regObj && typeof regObj.participantId === 'object' ? regObj.participantId : null;
                  return (
                    <tr key={ev._id}>
                      <td className="py-3 px-4 font-semibold text-navy-900">{evObj?.title}</td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        {regObj?.teamId?.name || p?.name} <span className="font-mono text-slate-400">({regObj?.registrationCode})</span>
                      </td>
                      <td className="py-3 px-4 text-right font-display font-bold text-navy-900 tabular-nums">
                        {ev.totalScore} / {ev.maxPossibleScore}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 tabular-nums">{formatDateTime(ev.submittedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
