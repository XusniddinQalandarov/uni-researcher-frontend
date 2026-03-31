'use client';

import { useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import api from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MapPin, Globe, ArrowLeft, RefreshCw, CheckCircle, AlertCircle, Clock, Upload, Sparkles, GraduationCap, DollarSign, Building2, TrendingUp, FileText, Image as ImageIcon, File as FileIcon, Download, Trash2 } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/lib/store';
import { toast } from 'sonner';
import {
  listUniversityFiles,
  uploadUniversityFile,
  deleteUniversityFile,
  downloadUniversityFile,
  type UniversityDocument,
} from '@/lib/universityFilesApi';

function SectionStatus({ status }: { status?: string }) {
  if (!status || status === 'pending') return <Clock className="h-3 w-3 text-muted-foreground/40" />;
  if (status === 'ok') return <CheckCircle className="h-3 w-3 text-emerald-500" />;
  if (status === 'partial') return <AlertCircle className="h-3 w-3 text-amber-500" />;
  return <AlertCircle className="h-3 w-3 text-red-400" />;
}

function StatCard({ label, value, icon: Icon }: { label: string; value: string; icon?: any }) {
  return (
    <div className="flex flex-col gap-1 p-3 rounded-lg bg-muted/30 border border-border/30">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">{label}</p>
      <div className="flex items-center gap-1.5">
        {Icon && <Icon className="h-3.5 w-3.5 text-primary/60" />}
        <p className="text-lg font-bold tracking-tight text-foreground">{value}</p>
      </div>
    </div>
  );
}

function ResearchSources({ sources }: { sources: Array<{ url: string; title: string; domain: string; fetched_at: string }> }) {
  const [open, setOpen] = useState(false);
  if (!sources || sources.length === 0) return null;

  return (
    <div className="pt-3 border-t border-border/30">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 text-[12px] font-medium text-muted-foreground hover:text-foreground transition-colors w-full"
      >
        <Globe className="h-3.5 w-3.5" />
        Research Sources ({sources.length})
        <span className="text-[10px] ml-auto">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="mt-2 space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {sources.map((s, i) => (
            <a
              key={i}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/40 transition-colors group"
            >
              <img
                src={`https://www.google.com/s2/favicons?domain=${s.domain}&sz=16`}
                alt=""
                className="h-4 w-4 shrink-0 rounded-sm"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
              <span className="text-[12px] text-foreground/80 group-hover:text-foreground truncate flex-1">
                {s.title || s.url}
              </span>
              <span className="text-[11px] text-muted-foreground/60 shrink-0">{s.domain}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function getFileIcon(mimeType: string) {
  if (mimeType.startsWith('image/')) return <ImageIcon className="h-4 w-4 text-blue-400" />;
  if (mimeType === 'application/pdf') return <FileText className="h-4 w-4 text-red-400" />;
  return <FileIcon className="h-4 w-4 text-muted-foreground/60" />;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function UniversityFilesTab({
  universityId,
  isAdmin,
}: {
  universityId: string;
  isAdmin: boolean;
}) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: files = [], isLoading } = useQuery({
    queryKey: ['university-files', universityId],
    queryFn: () => listUniversityFiles(universityId),
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadUniversityFile(universityId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['university-files', universityId] });
      toast.success('File uploaded successfully');
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      toast.error(msg ?? 'Upload failed');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (documentId: string) => deleteUniversityFile(universityId, documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['university-files', universityId] });
      toast.success('File deleted');
    },
    onError: () => toast.error('Delete failed'),
  });

  return (
    <div className="pt-5 animate-fade-in space-y-4">
      {isAdmin && (
        <div className="flex justify-end">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) { uploadMutation.mutate(f); e.target.value = ''; }
            }}
          />
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs gap-1.5 border-border/50 text-muted-foreground hover:text-foreground hover:border-border"
            disabled={uploadMutation.isPending}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploadMutation.isPending
              ? <RefreshCw className="h-3 w-3 animate-spin" />
              : <Upload className="h-3 w-3" />}
            {uploadMutation.isPending ? 'Uploading…' : 'Upload File'}
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="py-16 text-center text-muted-foreground text-sm">Loading files…</div>
      ) : files.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground text-sm">
          {isAdmin ? 'No files yet. Use the Upload button to add documents.' : 'No files uploaded yet.'}
        </div>
      ) : (
        <Card className="card-premium rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-border/30">
                <TableHead className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70">File</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70">Size</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70">Uploaded</TableHead>
                <TableHead className="w-[80px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {files.map((doc: UniversityDocument) => (
                <TableRow key={doc.id} className="border-border/20 hover:bg-muted/20 transition-colors">
                  <TableCell className="py-3">
                    <div className="flex items-center gap-2">
                      {getFileIcon(doc.mime_type)}
                      <span className="text-[13px] font-medium text-foreground truncate max-w-[300px]">
                        {doc.original_filename}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-[13px] text-foreground/70">{formatBytes(doc.file_size)}</TableCell>
                  <TableCell className="text-[12px] text-muted-foreground">
                    {new Date(doc.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 justify-end">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-foreground"
                        onClick={() => downloadUniversityFile(universityId, doc.id, doc.original_filename)}
                        title="Download"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                      {isAdmin && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          disabled={deleteMutation.isPending}
                          onClick={() => deleteMutation.mutate(doc.id)}
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}

export default function UniversityProfilePage() {
  const queryClient = useQueryClient();
  const { workspace, user } = useAuthStore();
  const isAdmin = !!(user as any)?.is_platform_admin;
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
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-primary/10 blur-xl scale-150 animate-subtle-pulse" />
          <RefreshCw className="relative h-8 w-8 text-primary animate-spin" />
        </div>
        <p className="text-sm text-muted-foreground">{t('loading')}</p>
      </div>
    );
  }

  if (!uni) {
    return <div className="text-center py-20 text-muted-foreground">University not found</div>;
  }

  const isPending = uni.data_source === 'pending';
  const isProcessingPdf = uni.data_source === 'processing_pdf';
  const adm = uni.admissions_data;
  const fin = uni.financials_data;
  const campus = uni.campus_data;
  const outcomes = uni.outcomes_data;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Processing Banners */}
      {isProcessingPdf && (
        <Card className="bg-primary/[0.04] border-primary/20 shadow-none">
          <CardContent className="flex items-center gap-4 py-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
              <RefreshCw className="h-4 w-4 animate-spin text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Extracting data from uploaded PDF…</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Running AI extraction on the uploaded admission guidelines. This usually takes 20–60 seconds.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
      {isPending && (
        <Card className="bg-primary/[0.04] border-primary/20 shadow-none">
          <CardContent className="flex items-center gap-4 py-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
              <Sparkles className="h-4 w-4 animate-subtle-pulse text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                AI Agent is researching &ldquo;{uni.name_en}&rdquo;…
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Extracting tuition, GPA cutoffs, admissions requirements, and programs. This page will update automatically.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Page Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/universities">
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full hover:bg-muted/60">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold tracking-tight truncate">{uni.name_en}</h1>
          {uni.name_ko && <p className="text-sm text-muted-foreground truncate">{uni.name_ko}</p>}
        </div>
      </div>

      {/* Overview Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Main Overview */}
        <Card className="lg:col-span-2 card-premium rounded-xl">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-[15px] font-semibold">Overview</CardTitle>
              <div className="flex items-center gap-2">
                {!isPending && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs gap-1.5 border-border/50 text-muted-foreground hover:text-foreground hover:border-border"
                    onClick={async () => {
                      try {
                        await api.post(`/workspaces/${workspace?.id}/universities/${id}/refresh`);
                        queryClient.invalidateQueries({ queryKey: ['university', id] });
                        toast.success('Refresh started — data will update shortly');
                      } catch (err) {
                        console.error(err);
                        toast.error('Refresh failed');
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
                  className="h-7 text-xs gap-1.5 border-border/50 text-muted-foreground hover:text-foreground hover:border-border"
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
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Location & source */}
            <div className="flex flex-wrap gap-3 text-[13px] text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground/50" />
                <span>{uni.location?.city}{uni.location?.city && uni.location?.country ? ', ' : ''}{uni.location?.country}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-muted-foreground/50" />
                <span>Source: {uni.data_source}</span>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard
                label="QS Rank"
                value={uni.rankings?.qs_rank ? `#${uni.rankings.qs_rank}` : 'N/A'}
                icon={TrendingUp}
              />
              <StatCard
                label="Acceptance"
                value={adm?.acceptance_rate_range || (uni.acceptance_rate ? `${(uni.acceptance_rate * 100).toFixed(0)}%` : 'N/A')}
              />
              <StatCard
                label="GPA Range"
                value={adm?.gpa_25th || adm?.gpa_75th
                  ? `${adm.gpa_25th ?? '?'}–${adm.gpa_75th ?? '?'}`
                  : (uni.avg_gpa ? String(uni.avg_gpa) : 'N/A')}
              />
              <StatCard
                label="Test Score"
                value={adm?.test_score_25th || adm?.test_score_75th
                  ? `${adm.test_score_25th ?? '?'}–${adm.test_score_75th ?? '?'}`
                  : (uni.avg_ielts ? String(uni.avg_ielts) : 'N/A')}
              />
            </div>

            {/* Employment row */}
            {outcomes?.employment_rate && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 pt-1">
                <StatCard label="Employment Rate" value={outcomes.employment_rate} />
                {outcomes.avg_salary_usd && (
                  <StatCard label="Avg Salary" value={`$${outcomes.avg_salary_usd.toLocaleString()}`} icon={DollarSign} />
                )}
              </div>
            )}
            <ResearchSources sources={uni.research_sources || []} />
          </CardContent>
        </Card>

        {/* Campus Life */}
        <Card className="card-premium rounded-xl">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
              <Building2 className="h-4 w-4 text-primary/60" />
              Campus Life
              <SectionStatus status={uni.campus_status} />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {campus?.campus_life && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-1">Overview</p>
                <p className="text-[13px] text-foreground/80 leading-relaxed">{campus.campus_life}</p>
              </div>
            )}
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-1">Housing</p>
              <p className="text-[13px] text-foreground/80">{campus?.housing || uni.campus_info?.housing || 'Not specified'}</p>
            </div>
            {campus?.facilities && campus.facilities.length > 0 && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-1.5">Facilities</p>
                <div className="flex flex-wrap gap-1">
                  {campus.facilities.map((f: string, i: number) => (
                    <Badge key={i} variant="secondary" className="text-[10px] font-medium bg-muted/50 border-0 px-2 py-0.5">{f}</Badge>
                  ))}
                </div>
              </div>
            )}
            {campus?.location_highlights && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-1">Location</p>
                <p className="text-[13px] text-foreground/80">{campus.location_highlights}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="programs" className="w-full">
        <TabsList className="bg-muted/30 border border-border/30 p-1 h-auto rounded-lg">
          <TabsTrigger value="programs" className="text-[13px] font-medium rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-1.5">
            Programs ({uni.programs?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="admissions" className="text-[13px] font-medium rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-1.5 gap-1.5">
            Admissions <SectionStatus status={uni.admissions_status} />
          </TabsTrigger>
          <TabsTrigger value="financials" className="text-[13px] font-medium rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-1.5 gap-1.5">
            Financials <SectionStatus status={uni.financials_status} />
          </TabsTrigger>
          <TabsTrigger value="outcomes" className="text-[13px] font-medium rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-1.5 gap-1.5">
            Outcomes <SectionStatus status={uni.outcomes_status} />
          </TabsTrigger>
          <TabsTrigger value="scholarships" className="text-[13px] font-medium rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-1.5">
            Scholarships
          </TabsTrigger>
          <TabsTrigger value="files" className="text-[13px] font-medium rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-1.5">
            Files
          </TabsTrigger>
        </TabsList>

        {/* Programs Tab */}
        <TabsContent value="programs" className="pt-5 space-y-6 animate-fade-in">
          {(() => {
            const programs: any[] = uni.programs || [];
            const groups = [
              { key: 'bachelor', label: 'Bachelor\'s Degrees', icon: '🎓' },
              { key: 'master', label: 'Master\'s Degrees', icon: '📚' },
              { key: 'phd', label: 'PhD / Doctoral', icon: '🔬' },
              { key: 'language_course', label: 'Language Courses', icon: '🌐' },
            ];
            const hasAny = groups.some(g => programs.some(p => p.degree_level === g.key));
            if (!hasAny && programs.length === 0) return (
              <div className="py-16 text-center text-muted-foreground">No programs data available.</div>
            );
            const knownKeys = groups.map(g => g.key);
            const other = programs.filter(p => !knownKeys.includes(p.degree_level));
            const allGroups = [
              ...groups,
              ...(other.length ? [{ key: '__other__', label: 'Other Programs', icon: '📋' }] : []),
            ];
            return allGroups.map(group => {
              const list = group.key === '__other__' ? other : programs.filter(p => p.degree_level === group.key);
              if (!list.length) return null;
              return (
                <div key={group.key} className="animate-fade-in">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/40 border border-border/30 text-xs font-semibold mb-3 text-foreground/80">
                    <span>{group.icon}</span> {group.label} <span className="text-muted-foreground font-normal">({list.length})</span>
                  </div>
                  <Card className="card-premium rounded-xl overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent border-border/30">
                          <TableHead className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70">Program Name</TableHead>
                          <TableHead className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70">Duration</TableHead>
                          <TableHead className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70">Tuition (USD)</TableHead>
                          <TableHead className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70">Requirements</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {list.map((prog: any) => (
                          <TableRow key={prog.id} className="border-border/20 hover:bg-muted/20 transition-colors">
                            <TableCell className="py-3">
                              <div className="font-medium text-[13px] text-foreground">{prog.name_en}</div>
                              <div className="text-[11px] text-muted-foreground mt-0.5">{prog.field_of_study}</div>
                            </TableCell>
                            <TableCell className="text-[13px] text-foreground/70">{prog.duration_months ? `${prog.duration_months} mo` : '—'}</TableCell>
                            <TableCell className="text-[13px]">
                              {prog.tuition_usd ? (
                                <span className="font-medium text-foreground">${Math.round(prog.tuition_usd).toLocaleString()}</span>
                              ) : (
                                <span className="text-muted-foreground/50">—</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {prog.admission_requirements?.min_gpa && (
                                  <Badge variant="outline" className="text-[10px] border-border/40 text-muted-foreground font-medium px-1.5 py-0">
                                    GPA: {prog.admission_requirements.min_gpa}
                                  </Badge>
                                )}
                                {prog.admission_requirements?.min_ielts && (
                                  <Badge variant="outline" className="text-[10px] border-border/40 text-muted-foreground font-medium px-1.5 py-0">
                                    IELTS: {prog.admission_requirements.min_ielts}
                                  </Badge>
                                )}
                                {prog.admission_requirements?.min_toefl && (
                                  <Badge variant="outline" className="text-[10px] border-border/40 text-muted-foreground font-medium px-1.5 py-0">
                                    TOEFL: {prog.admission_requirements.min_toefl}
                                  </Badge>
                                )}
                                {prog.admission_requirements?.application_deadline && (
                                  <Badge variant="secondary" className="text-[10px] font-medium bg-primary/[0.05] text-primary/70 border-0 px-1.5 py-0">
                                    Due: {prog.admission_requirements.application_deadline}
                                  </Badge>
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
        <TabsContent value="admissions" className="pt-5 animate-fade-in">
          {!adm ? (
            <div className="py-16 text-center text-muted-foreground">
              Admissions data not yet extracted.
              {uni.admissions_status === 'failed' && ' (Extraction failed — try refreshing.)'}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              <Card className="card-premium rounded-xl">
                <CardHeader className="pb-2">
                  <CardTitle className="text-[15px] font-semibold">Entry Requirements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {adm.acceptance_rate_range && (
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-0.5">Acceptance Rate</p>
                      <p className="text-lg font-bold text-foreground">{adm.acceptance_rate_range}</p>
                    </div>
                  )}
                  {(adm.gpa_25th || adm.gpa_75th) && (
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-0.5">GPA (25th–75th percentile)</p>
                      <p className="text-lg font-bold text-foreground">{adm.gpa_25th ?? '?'} – {adm.gpa_75th ?? '?'}</p>
                    </div>
                  )}
                  {(adm.test_score_25th || adm.test_score_75th) && (
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-0.5">Test Score (25th–75th)</p>
                      <p className="text-lg font-bold text-foreground">{adm.test_score_25th ?? '?'} – {adm.test_score_75th ?? '?'}</p>
                    </div>
                  )}
                  {adm.interview_process && (
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-0.5">Interview</p>
                      <p className="text-[13px] text-foreground/80">{adm.interview_process}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="card-premium rounded-xl">
                <CardHeader className="pb-2">
                  <CardTitle className="text-[15px] font-semibold">Application Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {adm.application_deadlines?.length > 0 && (
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-2">Deadlines</p>
                      <div className="space-y-2">
                        {adm.application_deadlines.map((d: any, i: number) => (
                          <div key={i} className="flex justify-between text-[13px] py-1.5 border-b border-border/20 last:border-0">
                            <span className="text-foreground/80">
                              {d.program || 'General'}
                              <Badge variant="outline" className="ml-1.5 text-[9px] border-border/30 text-muted-foreground px-1.5 py-0">{d.type}</Badge>
                            </span>
                            <span className="font-medium text-foreground">{d.deadline}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {adm.required_docs?.length > 0 && (
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-2">Required Documents</p>
                      <ul className="list-none space-y-1.5">
                        {adm.required_docs.map((doc: string, i: number) => (
                          <li key={i} className="text-[13px] text-foreground/80 flex items-center gap-2">
                            <div className="h-1 w-1 rounded-full bg-primary/40 shrink-0" />
                            {doc}
                          </li>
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
        <TabsContent value="financials" className="pt-5 animate-fade-in">
          {!fin ? (
            <div className="py-16 text-center text-muted-foreground">
              Financial data not yet extracted.
              {uni.financials_status === 'failed' && ' (Extraction failed — try refreshing.)'}
            </div>
          ) : (
            <div className="space-y-5">
              {fin.tuition_by_program?.length > 0 && (
                <Card className="card-premium rounded-xl overflow-hidden">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-[15px] font-semibold flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-primary/60" />
                      Tuition by Program
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border/30 hover:bg-transparent">
                          <TableHead className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70">Program</TableHead>
                          <TableHead className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70">Annual (USD)</TableHead>
                          <TableHead className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70">Notes</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {fin.tuition_by_program.map((t: any, i: number) => (
                          <TableRow key={i} className="border-border/20 hover:bg-muted/20 transition-colors">
                            <TableCell className="font-medium text-[13px]">{t.program}</TableCell>
                            <TableCell className="text-[13px] font-medium">{t.annual_usd != null ? `$${t.annual_usd.toLocaleString()}` : '—'}</TableCell>
                            <TableCell className="text-[13px] text-muted-foreground">{t.notes || '—'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}

              <div className="grid gap-5 md:grid-cols-2">
                {fin.living_cost_estimate_usd && (
                  <Card className="card-premium rounded-xl">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-[15px] font-semibold">Living Costs</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-3xl font-bold tracking-tight text-foreground">
                        ${fin.living_cost_estimate_usd.toLocaleString()}
                        <span className="text-sm font-normal text-muted-foreground ml-1">/year</span>
                      </p>
                      {fin.funding_notes && <p className="text-[13px] text-muted-foreground mt-2 leading-relaxed">{fin.funding_notes}</p>}
                    </CardContent>
                  </Card>
                )}

                {fin.scholarships?.length > 0 && (
                  <Card className="card-premium rounded-xl">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-[15px] font-semibold">Scholarships ({fin.scholarships.length})</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {fin.scholarships.slice(0, 3).map((s: any, i: number) => (
                        <div key={i} className="border-b border-border/20 pb-2.5 last:border-0 last:pb-0">
                          <div className="text-[13px] font-medium text-foreground">{s.name}</div>
                          {s.amount_usd && <div className="text-emerald-600 text-[13px] font-semibold">${s.amount_usd.toLocaleString()}</div>}
                          <div className="text-[12px] text-muted-foreground mt-0.5">{s.eligibility}</div>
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
        <TabsContent value="outcomes" className="pt-5 animate-fade-in">
          {!outcomes ? (
            <div className="py-16 text-center text-muted-foreground">
              Outcomes data not yet extracted.
              {uni.outcomes_status === 'failed' && ' (Extraction failed — try refreshing.)'}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              <Card className="card-premium rounded-xl">
                <CardHeader className="pb-2">
                  <CardTitle className="text-[15px] font-semibold flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-primary/60" />
                    Career Outcomes
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {outcomes.employment_rate && (
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-0.5">Employment Rate</p>
                      <p className="text-3xl font-bold tracking-tight text-foreground">{outcomes.employment_rate}</p>
                    </div>
                  )}
                  {outcomes.avg_salary_usd && (
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-0.5">Avg Starting Salary</p>
                      <p className="text-xl font-bold text-foreground">${outcomes.avg_salary_usd.toLocaleString()}<span className="text-sm font-normal text-muted-foreground">/yr</span></p>
                    </div>
                  )}
                  {outcomes.top_employers?.length > 0 && (
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-1.5">Top Employers</p>
                      <div className="flex flex-wrap gap-1">
                        {outcomes.top_employers.map((e: string, i: number) => (
                          <Badge key={i} variant="secondary" className="text-[10px] font-medium bg-muted/50 border-0 px-2 py-0.5">{e}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {outcomes.alumni_network_notes && (
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70 mb-0.5">Alumni Network</p>
                      <p className="text-[13px] text-foreground/80 leading-relaxed">{outcomes.alumni_network_notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {outcomes.program_rankings?.length > 0 && (
                <Card className="card-premium rounded-xl">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-[15px] font-semibold">Program Rankings</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {outcomes.program_rankings.map((r: any, i: number) => (
                        <div key={i} className="flex justify-between text-[13px] py-2 border-b border-border/20 last:border-0">
                          <div>
                            <span className="font-medium text-foreground">{r.field}</span>
                            <span className="text-muted-foreground/60 ml-1 text-[11px]">· {r.source} {r.year}</span>
                          </div>
                          <Badge variant="outline" className="text-[10px] font-semibold border-border/40 text-foreground/70">#{r.rank}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        {/* Scholarships Tab */}
        <TabsContent value="scholarships" className="pt-5 animate-fade-in">
          <div className="grid gap-5 md:grid-cols-2">
            {uni.scholarships?.map((schol: any, i: number) => (
              <Card key={i} className="card-premium rounded-xl">
                <CardHeader className="pb-2">
                  <CardTitle className="text-[15px] font-semibold">{schol.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-semibold text-emerald-600">{schol.amount}</p>
                  <p className="text-[13px] text-muted-foreground mt-1.5">{schol.eligibility}</p>
                </CardContent>
              </Card>
            ))}
            {fin?.scholarships?.map((s: any, i: number) => (
              <Card key={`fin-${i}`} className="card-premium rounded-xl">
                <CardHeader className="pb-2">
                  <CardTitle className="text-[15px] font-semibold">{s.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  {s.amount_usd && <p className="text-sm font-semibold text-emerald-600">${s.amount_usd.toLocaleString()}</p>}
                  <p className="text-[13px] text-muted-foreground mt-1">{s.eligibility}</p>
                  {s.deadline && <p className="text-[11px] text-muted-foreground/60 mt-1.5">Deadline: {s.deadline}</p>}
                  {s.renewable && <Badge variant="outline" className="mt-2 text-[10px] border-border/40 text-muted-foreground">Renewable</Badge>}
                </CardContent>
              </Card>
            ))}
            {(!uni.scholarships || uni.scholarships.length === 0) && (!fin?.scholarships || fin.scholarships.length === 0) && (
              <div className="col-span-full py-16 text-center text-muted-foreground">
                No scholarships data available.
              </div>
            )}
          </div>
        </TabsContent>

        {/* Files Tab */}
        <TabsContent value="files">
          <UniversityFilesTab universityId={id as string} isAdmin={isAdmin} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
