'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { useRouter } from '@/i18n/routing';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, DatabaseBackup, Play, Plus, RotateCcw } from 'lucide-react';

export default function AdminPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [page, setPage] = useState(1);
  const [scraping, setScraping] = useState(false);
  const [retrying, setRetrying] = useState<string | null>(null);

  if (user && user.system_role !== 'admin') {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
        <p className="text-neutral-500 mt-2">You do not have permission to view the admin panel.</p>
        <Button className="mt-4" onClick={() => router.push('/dashboard')}>Return to Dashboard</Button>
      </div>
    );
  }

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-jobs', page],
    queryFn: async () => {
      const res = await api.get('/admin/jobs', { params: { page, limit: 15 } });
      return res.data;
    },
    refetchInterval: 10000,
  });

  const handleScrapeAll = async () => {
    if (!window.confirm('Are you sure you want to scrape ALL universities? This will consume significant LLM credits.')) return;
    setScraping(true);
    try {
      await api.post('/admin/scrape/all');
      toast.success('Scraping jobs enqueued successfully!');
      refetch();
    } catch (err: any) {
      toast.error(err.response?.data?.detail?.error || 'Failed to start scraping');
    } finally {
      setScraping(false);
    }
  };

  const handleRetry = async (jobId: string) => {
    setRetrying(jobId);
    try {
      const res = await api.post(`/admin/jobs/${jobId}/retry`);
      toast.success(`Retry job created (${res.data.new_job_id.substring(0, 8)}...)`);
      refetch();
    } catch (err: any) {
      toast.error(err.response?.data?.detail?.error || 'Failed to retry job');
    } finally {
      setRetrying(null);
    }
  };

  const statusConfig: Record<string, { className: string; label: string }> = {
    pending: { className: 'bg-yellow-100 text-yellow-800', label: 'Pending' },
    running: { className: 'bg-blue-100 text-blue-800', label: 'Running' },
    completed: { className: 'bg-green-100 text-green-800', label: 'Completed' },
    completed_partial: { className: 'bg-teal-100 text-teal-800', label: 'Partial' },
    failed: { className: 'bg-red-100 text-red-800', label: 'Failed' },
    done: { className: 'bg-green-100 text-green-800', label: 'Done' },
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <DatabaseBackup className="h-6 w-6 text-indigo-600" />
            Admin Control Panel
          </h1>
          <p className="text-neutral-500">Manage global settings, crawling jobs, and university data.</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="gap-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-indigo-200"
            onClick={handleScrapeAll}
            disabled={scraping}
          >
            <Play className="h-4 w-4" />
            {scraping ? 'Starting Jobs...' : 'Scrape All Universities'}
          </Button>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Manual Entry
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Scraping Jobs</CardTitle>
              <CardDescription>Status of automated AI web scraping for universities.</CardDescription>
            </div>
            <Button variant="ghost" size="icon" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 text-neutral-500" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Job ID</TableHead>
                <TableHead>University</TableHead>
                <TableHead>Trigger</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Retries</TableHead>
                <TableHead className="text-right">Created At</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-24 text-neutral-500">Loading jobs...</TableCell>
                </TableRow>
              ) : data?.data?.map((job: any) => {
                const sc = statusConfig[job.status] ?? { className: 'bg-neutral-100 text-neutral-700', label: job.status };
                return (
                  <TableRow key={job.id}>
                    <TableCell className="font-mono text-xs">{job.id.substring(0, 8)}</TableCell>
                    <TableCell className="font-medium">{job.university_name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{job.triggered_by}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={`${sc.className} hover:${sc.className} border-none`}>{sc.label}</Badge>
                      {job.error_message && (
                        <div className="text-xs text-red-500 mt-1 max-w-[200px] truncate" title={job.error_message}>
                          {job.error_message}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-center text-sm">
                      {job.retry_count > 0 ? (
                        <Badge variant="outline" className="text-xs">{job.retry_count}×</Badge>
                      ) : (
                        <span className="text-neutral-300">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-sm text-neutral-500">
                      {new Date(job.created_at).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {(job.status === 'failed' || job.status === 'completed_partial') && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          title="Retry this job"
                          disabled={retrying === job.id}
                          onClick={() => handleRetry(job.id)}
                        >
                          <RotateCcw className={`h-3.5 w-3.5 text-neutral-500 ${retrying === job.id ? 'animate-spin' : ''}`} />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {data?.data?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-24 text-neutral-500">
                    No scraping jobs found in the database.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {data?.total > 15 && (
            <div className="flex justify-center gap-2 mt-4">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
              <span className="text-sm text-neutral-500 self-center">Page {page}</span>
              <Button variant="outline" size="sm" disabled={data?.data?.length < 15} onClick={() => setPage(p => p + 1)}>Next</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
