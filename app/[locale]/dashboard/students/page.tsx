'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Search, Brain } from 'lucide-react';
import { Link, useRouter } from '@/i18n/routing';
import { Badge } from '@/components/ui/badge';

export default function StudentsPage() {
  const t = useTranslations('Common');
  const router = useRouter();
  const workspace = useAuthStore((state) => state.workspace);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['students', workspace?.id, page],
    queryFn: async () => {
      const res = await api.get(`/workspaces/${workspace?.id}/students`, {
        params: { page, limit: 10 }
      });
      return res.data;
    },
    enabled: !!workspace?.id,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Students</h1>
        <Link href="/dashboard/students/new">
          <Button className="w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Add Student
          </Button>
        </Link>
      </div>

      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Target Countries</TableHead>
              <TableHead>GPA</TableHead>
              <TableHead>IELTS</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  {t('loading')}
                </TableCell>
              </TableRow>
            ) : data?.data?.map((student: any) => (
              <TableRow key={student.id} className="cursor-pointer hover:bg-neutral-50" onClick={() => router.push(`/dashboard/students/${student.id}`)}>
                <TableCell className="font-medium">
                  {student.name}
                  <div className="text-xs text-neutral-500">{student.field_of_study || 'Undecided major'}</div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {student.target_countries?.map((c: string) => (
                      <Badge key={c} variant="secondary" className="text-xs">{c}</Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell>{student.gpa ? `${student.gpa} / ${student.gpa_scale}` : '-'}</TableCell>
                <TableCell>{student.ielts_score || '-'}</TableCell>
                <TableCell className="text-right">
                  <Link href={`/dashboard/students/${student.id}/match`} onClick={(e) => e.stopPropagation()}>
                    <Button variant="outline" size="sm" className="gap-1 border-blue-200 text-blue-700 hover:bg-blue-50">
                      <Brain className="h-4 w-4" />
                      Run AI Match
                    </Button>
                  </Link>
                </TableCell>
              </TableRow>
            ))}
            {data?.data?.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-neutral-500">
                  No students found. Add one to get started.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
