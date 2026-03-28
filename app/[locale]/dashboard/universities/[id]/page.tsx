'use client';

import { useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import api from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MapPin, Globe, ArrowLeft, RefreshCw, CheckCircle, AlertCircle, Clock, Upload } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/lib/store';
import { toast } from 'sonner';

function SectionStatus({ status }: { status?: string }) {
  if (!status || status === 'pending') return <Clock className="h-3 w-3 text-neutral-400" />;
  if (status === 'ok') return <CheckCircle className="h-3 w-3 text-green-500" />;
  if (status === 'partial') return <AlertCircle className="h-3 w-3 text-yellow-500" />;
  return <AlertCircle className="h-3 w-3 text-red-400" />;
}

export default function UniversityProfilePage() {
  const queryClient = useQueryClient();
  const { workspace } = useAuthStore();
  const { id } = useParams();
  const t = useTranslations('Common');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handlePdfUpload = async (file: File) => {
    setUploading(true);
    const form = new FormData();
    form.append('file', file);
    try {
      await api.post(`/universities/${id}/upload-pdf`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('PDF received — extracting data, page will update automatically');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      toast.error(msg ?? 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const { data: uni, isLoading } = useQuery({
    queryKey: ['university', id],
    queryFn: async () => {
      const res = await api.get(`/universities/${id}`);
      return res.data;
    },
    refetchInterval: (query) => {
      const src = query.state.data?.data_source;
      return src === 'pending' || src === 'processing_pdf' ? 4000 : false;
    },
  });

  if (isLoading) {
    return (
      <div className="flex flex-col h-64 items-center justify-center gap-4">
        <RefreshCw className="h-8 w-8 text-blue-500 animate-spin" />
        <p className="text-neutral-500">{t('loading')}</p>
      </div>
    );
  }

  if (!uni) {
    return <div>University not found</div>;
  }

  const isPending = uni.data_source === 'pending';
  const isProcessingPdf = uni.data_source === 'processing_pdf';
  const adm = uni.admissions_data;
  const fin = uni.financials_data;
  const campus = uni.campus_data;
  const outcomes = uni.outcomes_data;

  return (
    <div className="space-y-6">
      {isProcessingPdf && (
        <Card className="bg-purple-50 border-purple-200">
          <CardHeader className="py-4">
            <CardTitle className="text-purple-900 flex items-center gap-3 text-lg">
              <RefreshCw className="h-5 w-5 animate-spin text-purple-600" />
              Extracting data from uploaded PDF…
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            <p className="text-sm text-purple-700">
              Running AI extraction on the uploaded admission guidelines. This usually takes 20–60 seconds.
            </p>
          </CardContent>
        </Card>
      )}
      {isPending && (
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader className="py-4">
            <CardTitle className="text-blue-900 flex items-center gap-3 text-lg">
              <RefreshCw className="h-5 w-5 animate-spin text-blue-600" />
              AI Agent is Deep Researching &ldquo;{uni.name_en}&rdquo;...
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            <p className="text-sm text-blue-700 max-w-2xl">
              We are currently researching the web to extract tuition, GPA cutoffs, admissions requirements, and programs.
              This usually takes 15–30 seconds. This page will update automatically.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="flex items-center gap-4">
        <Link href="/dashboard/universities">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{uni.name_en}</h1>
          {uni.name_ko && <p className="text-neutral-500">{uni.name_ko}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2 text-neutral-600">
                <MapPin className="h-4 w-4" />
                <span>{uni.location?.city}, {uni.location?.country}</span>
              </div>
              <div className="flex items-center gap-2 text-neutral-600">
                <Globe className="h-4 w-4" />
                <span>Source: {uni.data_source}</span>
              </div>
              {!isPending && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={async () => {
                    try {
                      await api.post(`/workspaces/${workspace?.id}/universities/${id}/refresh`);
                      queryClient.invalidateQueries({ queryKey: ['university', id] });
                    } catch (err) {
                      console.error(err);
                    }
                  }}
                >
                  <RefreshCw className="h-3 w-3" />
                  Refresh with AI
                </Button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handlePdfUpload(file);
                }}
              />
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs gap-1"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading ? (
                  <RefreshCw className="h-3 w-3 animate-spin" />
                ) : (
                  <Upload className="h-3 w-3" />
                )}
                {uploading ? 'Processing…' : 'Upload PDF'}
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 pt-4 border-t">
              <div>
                <p className="text-sm font-medium text-neutral-500">QS Rank</p>
                <p className="text-lg font-semibold">{uni.rankings?.qs_rank || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-neutral-500">Acceptance Rate</p>
                <p className="text-lg font-semibold">
                  {adm?.acceptance_rate_range || (uni.acceptance_rate ? `${(uni.acceptance_rate * 100).toFixed(0)}%` : 'N/A')}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-neutral-500">GPA Range</p>
                <p className="text-lg font-semibold">
                  {adm?.gpa_25th || adm?.gpa_75th
                    ? `${adm.gpa_25th ?? '?'}–${adm.gpa_75th ?? '?'}`
                    : (uni.avg_gpa || 'N/A')}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-neutral-500">Test Score</p>
                <p className="text-lg font-semibold">
                  {adm?.test_score_25th || adm?.test_score_75th
                    ? `${adm.test_score_25th ?? '?'}–${adm.test_score_75th ?? '?'}`
                    : (uni.avg_ielts || 'N/A')}
                </p>
              </div>
            </div>

            {outcomes?.employment_rate && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 pt-4 border-t">
                <div>
                  <p className="text-sm font-medium text-neutral-500">Employment Rate</p>
                  <p className="text-lg font-semibold">{outcomes.employment_rate}</p>
                </div>
                {outcomes.avg_salary_usd && (
                  <div>
                    <p className="text-sm font-medium text-neutral-500">Avg Salary</p>
                    <p className="text-lg font-semibold">${outcomes.avg_salary_usd.toLocaleString()}</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Campus Life
              <SectionStatus status={uni.campus_status} />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {campus?.campus_life && (
              <div>
                <p className="text-sm font-medium text-neutral-500">Overview</p>
                <p className="text-sm mt-1">{campus.campus_life}</p>
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-neutral-500">Housing</p>
              <p className="text-sm mt-1">{campus?.housing || uni.campus_info?.housing || 'Not specified'}</p>
            </div>
            {campus?.facilities && campus.facilities.length > 0 && (
              <div>
                <p className="text-sm font-medium text-neutral-500">Facilities</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {campus.facilities.map((f: string, i: number) => (
                    <Badge key={i} variant="secondary" className="text-xs">{f}</Badge>
                  ))}
                </div>
              </div>
            )}
            {campus?.location_highlights && (
              <div>
                <p className="text-sm font-medium text-neutral-500">Location</p>
                <p className="text-sm mt-1">{campus.location_highlights}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="programs" className="w-full">
        <TabsList>
          <TabsTrigger value="programs">
            Programs ({uni.programs?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="admissions" className="gap-1">
            Admissions <SectionStatus status={uni.admissions_status} />
          </TabsTrigger>
          <TabsTrigger value="financials" className="gap-1">
            Financials <SectionStatus status={uni.financials_status} />
          </TabsTrigger>
          <TabsTrigger value="outcomes" className="gap-1">
            Outcomes <SectionStatus status={uni.outcomes_status} />
          </TabsTrigger>
          <TabsTrigger value="scholarships">Scholarships</TabsTrigger>
        </TabsList>

        {/* Programs Tab */}
        <TabsContent value="programs" className="pt-4 space-y-6">
          {(() => {
            const programs: any[] = uni.programs || [];
            const groups = [
              { key: 'bachelor', label: 'Bachelor\'s Degrees', color: 'bg-blue-50 text-blue-700 border-blue-200' },
              { key: 'master', label: 'Master\'s Degrees', color: 'bg-purple-50 text-purple-700 border-purple-200' },
              { key: 'phd', label: 'PhD / Doctoral', color: 'bg-green-50 text-green-700 border-green-200' },
              { key: 'language_course', label: 'Language Courses', color: 'bg-orange-50 text-orange-700 border-orange-200' },
            ];
            const hasAny = groups.some(g => programs.some(p => p.degree_level === g.key));
            if (!hasAny && programs.length === 0) return (
              <div className="py-12 text-center text-neutral-500">No programs data available.</div>
            );
            // Programs with unknown degree_level fall into "Other"
            const knownKeys = groups.map(g => g.key);
            const other = programs.filter(p => !knownKeys.includes(p.degree_level));
            const allGroups = [
              ...groups,
              ...(other.length ? [{ key: '__other__', label: 'Other Programs', color: 'bg-neutral-50 text-neutral-700 border-neutral-200' }] : []),
            ];
            return allGroups.map(group => {
              const list = group.key === '__other__' ? other : programs.filter(p => p.degree_level === group.key);
              if (!list.length) return null;
              return (
                <div key={group.key}>
                  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold mb-3 ${group.color}`}>
                    {group.label} <span className="opacity-70">({list.length})</span>
                  </div>
                  <Card>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Program Name</TableHead>
                          <TableHead>Duration</TableHead>
                          <TableHead>Tuition (USD)</TableHead>
                          <TableHead>Requirements</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {list.map((prog: any) => (
                          <TableRow key={prog.id}>
                            <TableCell className="font-medium">
                              <div>{prog.name_en}</div>
                              <div className="text-xs text-neutral-500">{prog.field_of_study}</div>
                            </TableCell>
                            <TableCell>{prog.duration_months ? `${prog.duration_months} mo` : 'N/A'}</TableCell>
                            <TableCell>{prog.tuition_usd ? `$${Math.round(prog.tuition_usd).toLocaleString()}` : 'N/A'}</TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {prog.admission_requirements?.min_gpa && (
                                  <Badge variant="outline">GPA: {prog.admission_requirements.min_gpa}</Badge>
                                )}
                                {prog.admission_requirements?.min_ielts && (
                                  <Badge variant="outline">IELTS: {prog.admission_requirements.min_ielts}</Badge>
                                )}
                                {prog.admission_requirements?.min_toefl && (
                                  <Badge variant="outline">TOEFL: {prog.admission_requirements.min_toefl}</Badge>
                                )}
                                {prog.admission_requirements?.application_deadline && (
                                  <Badge variant="secondary" className="text-xs">Due: {prog.admission_requirements.application_deadline}</Badge>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Card>
                </div>
              );
            });
          })()}
        </TabsContent>

        {/* Admissions Tab */}
        <TabsContent value="admissions" className="pt-4">
          {!adm ? (
            <div className="py-12 text-center text-neutral-400">
              Admissions data not yet extracted.
              {uni.admissions_status === 'failed' && ' (Extraction failed — try refreshing.)'}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader><CardTitle className="text-base">Entry Requirements</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {adm.acceptance_rate_range && (
                    <div>
                      <p className="text-sm text-neutral-500">Acceptance Rate</p>
                      <p className="font-semibold">{adm.acceptance_rate_range}</p>
                    </div>
                  )}
                  {(adm.gpa_25th || adm.gpa_75th) && (
                    <div>
                      <p className="text-sm text-neutral-500">GPA (25th–75th percentile)</p>
                      <p className="font-semibold">{adm.gpa_25th ?? '?'} – {adm.gpa_75th ?? '?'}</p>
                    </div>
                  )}
                  {(adm.test_score_25th || adm.test_score_75th) && (
                    <div>
                      <p className="text-sm text-neutral-500">Test Score (25th–75th)</p>
                      <p className="font-semibold">{adm.test_score_25th ?? '?'} – {adm.test_score_75th ?? '?'}</p>
                    </div>
                  )}
                  {adm.interview_process && (
                    <div>
                      <p className="text-sm text-neutral-500">Interview</p>
                      <p className="text-sm">{adm.interview_process}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">Application Details</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {adm.application_deadlines?.length > 0 && (
                    <div>
                      <p className="text-sm text-neutral-500 mb-2">Deadlines</p>
                      <div className="space-y-1">
                        {adm.application_deadlines.map((d: any, i: number) => (
                          <div key={i} className="flex justify-between text-sm">
                            <span>{d.program || 'General'} <Badge variant="outline" className="ml-1 text-[10px]">{d.type}</Badge></span>
                            <span className="font-medium">{d.deadline}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {adm.required_docs?.length > 0 && (
                    <div>
                      <p className="text-sm text-neutral-500 mb-2">Required Documents</p>
                      <ul className="list-disc pl-4 space-y-1">
                        {adm.required_docs.map((doc: string, i: number) => (
                          <li key={i} className="text-sm">{doc}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* Financials Tab */}
        <TabsContent value="financials" className="pt-4">
          {!fin ? (
            <div className="py-12 text-center text-neutral-400">
              Financial data not yet extracted.
              {uni.financials_status === 'failed' && ' (Extraction failed — try refreshing.)'}
            </div>
          ) : (
            <div className="space-y-6">
              {fin.tuition_by_program?.length > 0 && (
                <Card>
                  <CardHeader><CardTitle className="text-base">Tuition by Program</CardTitle></CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Program</TableHead>
                          <TableHead>Annual (USD)</TableHead>
                          <TableHead>Notes</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {fin.tuition_by_program.map((t: any, i: number) => (
                          <TableRow key={i}>
                            <TableCell className="font-medium">{t.program}</TableCell>
                            <TableCell>${t.annual_usd?.toLocaleString() ?? 'N/A'}</TableCell>
                            <TableCell className="text-sm text-neutral-500">{t.notes || '—'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                {fin.living_cost_estimate_usd && (
                  <Card>
                    <CardHeader><CardTitle className="text-base">Living Costs</CardTitle></CardHeader>
                    <CardContent>
                      <p className="text-2xl font-bold">${fin.living_cost_estimate_usd.toLocaleString()}<span className="text-sm font-normal text-neutral-400">/yr</span></p>
                      {fin.funding_notes && <p className="text-sm text-neutral-600 mt-2">{fin.funding_notes}</p>}
                    </CardContent>
                  </Card>
                )}

                {fin.scholarships?.length > 0 && (
                  <Card>
                    <CardHeader><CardTitle className="text-base">Scholarships ({fin.scholarships.length})</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                      {fin.scholarships.slice(0, 3).map((s: any, i: number) => (
                        <div key={i} className="text-sm border-b pb-2 last:border-0 last:pb-0">
                          <div className="font-medium">{s.name}</div>
                          {s.amount_usd && <div className="text-green-600">${s.amount_usd.toLocaleString()}</div>}
                          <div className="text-neutral-500">{s.eligibility}</div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )}
        </TabsContent>

        {/* Outcomes Tab */}
        <TabsContent value="outcomes" className="pt-4">
          {!outcomes ? (
            <div className="py-12 text-center text-neutral-400">
              Outcomes data not yet extracted.
              {uni.outcomes_status === 'failed' && ' (Extraction failed — try refreshing.)'}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader><CardTitle className="text-base">Career Outcomes</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {outcomes.employment_rate && (
                    <div>
                      <p className="text-sm text-neutral-500">Employment Rate</p>
                      <p className="text-2xl font-bold">{outcomes.employment_rate}</p>
                    </div>
                  )}
                  {outcomes.avg_salary_usd && (
                    <div>
                      <p className="text-sm text-neutral-500">Avg Starting Salary</p>
                      <p className="text-xl font-semibold">${outcomes.avg_salary_usd.toLocaleString()}/yr</p>
                    </div>
                  )}
                  {outcomes.top_employers?.length > 0 && (
                    <div>
                      <p className="text-sm text-neutral-500 mb-2">Top Employers</p>
                      <div className="flex flex-wrap gap-1">
                        {outcomes.top_employers.map((e: string, i: number) => (
                          <Badge key={i} variant="secondary" className="text-xs">{e}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {outcomes.alumni_network_notes && (
                    <div>
                      <p className="text-sm text-neutral-500">Alumni Network</p>
                      <p className="text-sm">{outcomes.alumni_network_notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {outcomes.program_rankings?.length > 0 && (
                <Card>
                  <CardHeader><CardTitle className="text-base">Program Rankings</CardTitle></CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {outcomes.program_rankings.map((r: any, i: number) => (
                        <div key={i} className="flex justify-between text-sm border-b pb-2 last:border-0">
                          <div>
                            <span className="font-medium">{r.field}</span>
                            <span className="text-neutral-400 ml-1 text-xs">· {r.source} {r.year}</span>
                          </div>
                          <Badge variant="outline">#{r.rank}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        {/* Scholarships Tab (legacy) */}
        <TabsContent value="scholarships" className="pt-4">
          <div className="grid gap-4 md:grid-cols-2">
            {uni.scholarships?.map((schol: any, i: number) => (
              <Card key={i}>
                <CardHeader>
                  <CardTitle className="text-base">{schol.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-medium text-green-600">{schol.amount}</p>
                  <p className="text-sm mt-2">{schol.eligibility}</p>
                </CardContent>
              </Card>
            ))}
            {fin?.scholarships?.map((s: any, i: number) => (
              <Card key={`fin-${i}`}>
                <CardHeader>
                  <CardTitle className="text-base">{s.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  {s.amount_usd && <p className="text-sm font-medium text-green-600">${s.amount_usd.toLocaleString()}</p>}
                  <p className="text-sm mt-1">{s.eligibility}</p>
                  {s.deadline && <p className="text-xs text-neutral-400 mt-1">Deadline: {s.deadline}</p>}
                  {s.renewable && <Badge variant="outline" className="mt-2 text-xs">Renewable</Badge>}
                </CardContent>
              </Card>
            ))}
            {(!uni.scholarships || uni.scholarships.length === 0) && (!fin?.scholarships || fin.scholarships.length === 0) && (
              <div className="col-span-full py-12 text-center text-neutral-500">
                No scholarships data available.
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
