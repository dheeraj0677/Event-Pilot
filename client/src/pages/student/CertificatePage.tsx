import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Printer } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { Button, ErrorState, PageSkeleton } from '../../components/ui';
import { BrandMark, DemoBadge } from '../../components/common/Shared';

interface CertificateData {
  certificateCode: string;
  issuedAt: string;
  participantName: string;
  rollNumber?: string;
  department?: string;
  teamName?: string | null;
  eventTitle: string;
  eventDate: string;
  venue: string;
  rank?: number | null;
  isTied?: boolean;
  score?: number | null;
  maxScore?: number | null;
  isDemoData?: boolean;
}

export function CertificatePage() {
  const { registrationId } = useParams<{ registrationId: string }>();
  const [cert, setCert] = useState<CertificateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/registrations/${registrationId}/certificate`)
      .then((res) => setCert(res.data.data))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [registrationId]);

  if (loading) return <PageSkeleton />;
  if (error || !cert) return <ErrorState message={error || 'Certificate unavailable.'} />;

  return (
    <div className="space-y-6">
      <div className="no-print flex items-center justify-between gap-3">
        <Link to="/student/registrations" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Registrations
        </Link>
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Print / Save PDF
        </Button>
      </div>

      <div className="certificate-sheet max-w-3xl mx-auto bg-white rounded-2xl border-4 border-double border-navy-900 shadow-elevated p-8 sm:p-14 text-center relative overflow-hidden">
        <div className="flex items-center justify-between mb-8">
          <BrandMark />
          <div className="flex items-center gap-2">
            {cert.isDemoData && <DemoBadge compact />}
            <span className="text-[11px] font-mono text-slate-500">{cert.certificateCode}</span>
          </div>
        </div>

        <div className="mx-auto w-14 h-14 rounded-full bg-burgundy-50 text-burgundy-700 flex items-center justify-center mb-4">
          <Award className="h-7 w-7" />
        </div>
        <div className="text-xs font-semibold uppercase tracking-[0.25em] text-burgundy-700">
          Certificate of {cert.rank && cert.rank <= 3 ? 'Achievement' : 'Participation'}
        </div>
        <p className="text-sm text-slate-500 mt-4">This is proudly presented to</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-navy-900 mt-2">
          {cert.participantName}
        </h1>
        {(cert.rollNumber || cert.department) && (
          <p className="text-xs text-slate-500 mt-1">
            {cert.rollNumber} {cert.department ? `• ${cert.department}` : ''}
          </p>
        )}
        {cert.teamName && <p className="text-xs font-semibold text-burgundy-700 mt-1">Team: {cert.teamName}</p>}

        <p className="text-sm text-slate-600 mt-6 max-w-xl mx-auto leading-relaxed">
          for participating in <strong className="text-navy-900">{cert.eventTitle}</strong> held on{' '}
          <strong>{formatDate(cert.eventDate)}</strong> at {cert.venue}, organized at VIT-AP University via EventPilot.
        </p>

        {cert.rank && (
          <div className="mt-6 inline-flex items-center gap-3 rounded-full bg-navy-50 border border-navy-200 px-5 py-2 text-sm font-semibold text-navy-900">
            <span>Rank #{cert.rank}{cert.isTied ? ' (Joint)' : ''}</span>
            {cert.score != null && cert.maxScore != null && (
              <span className="text-burgundy-700 tabular-nums">
                Score: {cert.score.toFixed(2)} / {cert.maxScore}
              </span>
            )}
          </div>
        )}

        <div className="mt-12 pt-6 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-500">
          <div>Issued: {formatDate(cert.issuedAt)}</div>
          <div>Verify at <strong>/verify</strong> &bull; Code: <span className="font-mono">{cert.certificateCode}</span></div>
        </div>
      </div>
    </div>
  );
}
