import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Medal, Trophy } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { LeaderboardResponse } from '../../types';
import { Badge, Card, EmptyState, ErrorState, PageHeader, PageSkeleton } from '../../components/ui';
import { DemoBadge } from '../../components/common/Shared';

export function LeaderboardPublicPage() {
  const { id } = useParams<{ id: string }>();
  const [board, setBoard] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/events/${id}`)
      .then((evRes) => api.get(`/events/${evRes.data.data._id}/leaderboard`))
      .then((res) => setBoard(res.data.data))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10">
        <PageSkeleton />
      </div>
    );
  }
  if (error || !board) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10">
        <ErrorState message={error || 'Leaderboard unavailable.'} />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link to={`/events/${board.event.slug}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900 mb-4">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Event
      </Link>

      <PageHeader
        title={`${board.event.title} — Leaderboard`}
        subtitle={
          board.event.resultsPublished
            ? `Official results published ${formatDateTime(board.event.resultsPublishedAt)}`
            : 'Preview — unpublished live standings'
        }
        badge={
          <div className="flex items-center gap-2">
            <Badge status={board.event.resultsPublished ? 'completed' : 'draft'}>
              {board.event.resultsPublished ? 'Published' : 'Unpublished'}
            </Badge>
            {board.event.isDemoData && <DemoBadge />}
          </div>
        }
      />

      {board.hasUnresolvedTies && (
        <div className="mb-5 rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <div>
            <strong>Unresolved Tie(s) Detected:</strong> Standard competition ranking is shown with joint ranks. No winner is artificially invented.
          </div>
        </div>
      )}

      {board.entries.length === 0 ? (
        <EmptyState
          icon={<Trophy className="h-5 w-5" />}
          title="No evaluations submitted yet"
          description="Rankings will populate automatically once judges submit their criterion-wise scores."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/80 border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3 px-4 text-left">Rank</th>
                  <th className="py-3 px-4 text-left">Participant / Team</th>
                  {board.criteria.map((c) => (
                    <th key={c.name} className="py-3 px-3 text-right">
                      {c.name} <span className="text-slate-400">/{c.maxMarks}</span>
                    </th>
                  ))}
                  <th className="py-3 px-4 text-right">Total /{board.maxPossibleScore}</th>
                  <th className="py-3 px-4 text-left">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {board.entries.map((entry) => (
                  <tr key={entry.registrationId} className={entry.rank <= 3 ? 'bg-amber-400/[0.06]' : ''}>
                    <td className="py-3.5 px-4 font-display font-bold text-navy-900 tabular-nums whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        {entry.rank <= 3 && (
                          <Medal
                            className={`h-4 w-4 ${
                              entry.rank === 1
                                ? 'text-amber-500'
                                : entry.rank === 2
                                ? 'text-slate-400'
                                : 'text-amber-700'
                            }`}
                          />
                        )}
                        #{entry.rank}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-navy-900">{entry.displayName}</div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {entry.registrationCode}
                        {entry.rollNumber ? ` • ${entry.rollNumber}` : ''} &bull; {entry.judgesCount} judge(s)
                      </div>
                    </td>
                    {entry.criterionAverages.map((ca) => (
                      <td key={ca.criterionId} className="py-3.5 px-3 text-right tabular-nums text-slate-700">
                        {ca.avgScore.toFixed(1)}
                      </td>
                    ))}
                    <td className="py-3.5 px-4 text-right font-display font-bold text-navy-900 tabular-nums">
                      {entry.averageTotal.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {entry.isTied ? (
                        <Badge status="full">Tied</Badge>
                      ) : entry.resolvedByTieBreaker ? (
                        <span className="text-teal-700 font-medium">{entry.tieBreakerNote || 'Tie-break applied'}</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
