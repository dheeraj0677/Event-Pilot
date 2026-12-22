import React, { useState } from 'react';
import { Award, CheckCircle2, Search, XCircle } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { Button, Card, inputCls, PageHeader } from '../../components/ui';
import { DemoBadge } from '../../components/common/Shared';

export function VerifyCertificatePage() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    valid: boolean;
    certificateCode: string;
    participantName: string;
    teamName?: string | null;
    eventTitle: string;
    eventDate: string;
    venue: string;
    isDemoData?: boolean;
  } | null>(null);
  const [error, setError] = useState('');

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await api.get(`/certificates/verify/${encodeURIComponent(code.trim().toUpperCase())}`);
      setResult(res.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <PageHeader
        title="Verify Event Certificate"
        subtitle="Confirm authenticity of an EventPilot digital certificate using its unique verification code."
      />
      <Card className="p-6">
        <form onSubmit={verify} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. CERT-CV27-0001"
              className={`${inputCls} pl-9 font-mono uppercase`}
            />
          </div>
          <Button type="submit" loading={loading}>
            Verify Code
          </Button>
        </form>
        <p className="mt-2 text-[11px] text-slate-500">Demo certificate code: <code className="font-mono">CERT-CV27-0001</code></p>

        {error && (
          <div className="mt-5 rounded-xl bg-rose-500/15 border border-rose-500/35 p-4 flex items-center gap-3 text-sm text-rose-200">
            <XCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="mt-5 rounded-xl bg-emerald-500/10 border border-emerald-400/35 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-300 font-display font-bold">
                <CheckCircle2 className="h-5 w-5" />
                Verified Authentic Certificate
              </div>
              {result.isDemoData && <DemoBadge compact />}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-emerald-400/20">
              <div><span className="text-[#5C6661] block">Recipient</span><strong className="text-[#14211C]">{result.participantName}</strong></div>
              <div><span className="text-[#5C6661] block">Code</span><strong className="font-mono text-[#14211C]">{result.certificateCode}</strong></div>
              <div><span className="text-[#5C6661] block">Event</span><strong className="text-[#14211C]">{result.eventTitle}</strong></div>
              <div><span className="text-[#5C6661] block">Date &amp; Venue</span><strong className="text-[#14211C]">{formatDate(result.eventDate)} &bull; {result.venue}</strong></div>
              {result.teamName && <div><span className="text-[#5C6661] block">Team</span><strong className="text-[#14211C]">{result.teamName}</strong></div>}
            </div>
            <div className="text-[11px] text-emerald-300 flex items-center gap-1.5 pt-1">
              <Award className="h-3.5 w-3.5" /> Issued via EventPilot official published results record.
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
