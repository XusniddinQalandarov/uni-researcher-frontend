'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Brain, ArrowLeft, Save, Sparkles } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Alert, AlertDescription } from '@/components/ui/alert';

function ScoreBar({ label, score, color }: { label: string; score: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-neutral-500">{label}</span>
        <span className="font-medium">{score}</span>
      </div>
      <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

export default function StudentMatchPage() {
  const { id } = useParams();
  const t = useTranslations('Common');
  const workspace = useAuthStore((state) => state.workspace);

  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: student } = useQuery({
    queryKey: ['student', workspace?.id, id],
    queryFn: async () => {
      const res = await api.get(`/workspaces/${workspace?.id}/students`, { params: { limit: 100 } });
      return res.data.data.find((s: any) => s.id === id);
    },
    enabled: !!workspace?.id && !!id,
  });

  const handleRunMatch = async () => {
    if (!workspace) return;
    setRunning(true);
    setError('');

    try {
      const res = await api.post(`/workspaces/${workspace.id}/students/${id}/match`, {
        academic_year: '2025-2026',
      });
      setResults(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail?.error || 'Failed to run matching engine');
    } finally {
      setRunning(false);
    }
  };

  const handleSaveReport = async () => {
    if (!workspace || !results) return;
    setSaving(true);

    try {
      await api.post(`/workspaces/${workspace.id}/students/${id}/match/save`, results);
      toast.success('Match report saved to student profile!');
    } catch (err: any) {
      toast.error(err.response?.data?.detail?.error || 'Failed to save report');
    } finally {
      setSaving(false);
    }
  };

  const tierColors: Record<string, string> = {
    safety: 'bg-green-100 text-green-800',
    match: 'bg-blue-100 text-blue-800',
    reach: 'bg-orange-100 text-orange-800',
  };

  const scoreBarColor = (score: number) => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-blue-500';
    if (score >= 40) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/dashboard/students/${id}`}>
          <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">AI University Match</h1>
          {student && <p className="text-neutral-500">For {student.name}</p>}
        </div>
      </div>

      {!results && !running && (
        <Card className="max-w-xl mx-auto mt-12 text-center border-dashed border-2">
          <CardContent className="pt-10 pb-10 flex flex-col items-center">
            <div className="h-16 w-16 bg-blue-50 rounded-full flex items-center justify-center mb-6">
              <Brain className="h-8 w-8 text-blue-600" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Ready to find the best fit?</h2>
            <p className="text-neutral-500 mb-8 max-w-sm">
              Our AI engine will compare this student&apos;s GPA, budget, and preferences against our university database to recommend Safety, Match, and Reach options.
            </p>
            <Button size="lg" onClick={handleRunMatch} className="px-8">
              <Sparkles className="mr-2 h-4 w-4" />
              Analyze & Match Universities
            </Button>
            {error && <div className="text-red-500 mt-4 text-sm">{error}</div>}
          </CardContent>
        </Card>
      )}

      {running && (
        <div className="flex flex-col items-center justify-center py-20">
          <Brain className="h-12 w-12 text-blue-600 animate-pulse" />
          <p className="mt-4 text-lg font-medium text-neutral-600">Analyzing university requirements...</p>
          <p className="text-sm text-neutral-400 mt-2">Writing personalized narratives...</p>
        </div>
      )}

      {results && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Found {results.total} matching programs</h2>
            <Button variant="outline" onClick={handleSaveReport} disabled={saving}>
              <Save className="mr-2 h-4 w-4" />
              {saving ? 'Saving...' : 'Save Report Snapshot'}
            </Button>
          </div>

          <div className="grid gap-4">
            {results.results.map((r: any, idx: number) => (
              <Card key={idx}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle className="text-xl text-blue-900 flex items-center gap-2">
                        {r.university_name_en}
                        <Badge className={`${tierColors[r.tier]} px-2 uppercase tracking-wide text-[10px]`}>
                          {r.tier}
                        </Badge>
                      </CardTitle>
                      <p className="text-sm text-neutral-500 mt-1">{r.program_name}</p>
                    </div>
                    <div className="text-right shrink-0">
                      {r.tuition_usd && (
                        <div className="font-medium text-neutral-700">${r.tuition_usd.toLocaleString()}/yr</div>
                      )}
                      {r.overall_score !== undefined && (
                        <div className="text-2xl font-bold text-blue-700 mt-1">{r.overall_score}<span className="text-sm font-normal text-neutral-400">/100</span></div>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {r.overall_score !== undefined && (
                    <div className="grid grid-cols-3 gap-3 p-3 bg-neutral-50 rounded-lg border">
                      <ScoreBar label="GPA Fit" score={r.gpa_score ?? 0} color={scoreBarColor(r.gpa_score ?? 0)} />
                      <ScoreBar label="Language" score={r.language_score ?? 0} color={scoreBarColor(r.language_score ?? 0)} />
                      <ScoreBar label="Budget" score={r.budget_score ?? 0} color={scoreBarColor(r.budget_score ?? 0)} />
                    </div>
                  )}

                  <div className="text-sm text-neutral-700 bg-neutral-50 p-4 rounded-md border text-balance leading-relaxed">
                    <Sparkles className="inline-block h-4 w-4 text-blue-500 mr-2 -mt-1" />
                    <strong>AI Narrative:</strong> {r.narrative}
                  </div>

                  {r.gaps && r.gaps.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-neutral-500 uppercase mb-2">Identified Gaps to Address</p>
                      <ul className="list-disc pl-5 space-y-1">
                        {r.gaps.map((gap: string, i: number) => (
                          <li key={i} className="text-sm text-red-600">{gap}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}

            {results.total === 0 && (
              <Alert>
                <AlertDescription>
                  No match results found. Try adjusting the student&apos;s target countries or field of study.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
