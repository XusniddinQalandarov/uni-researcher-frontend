'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Brain, ArrowLeft, History, FileText } from 'lucide-react';
import { Link } from '@/i18n/routing';

export default function StudentProfilePage() {
  const { id } = useParams();
  const t = useTranslations('Common');
  const workspace = useAuthStore((state) => state.workspace);

  const { data: student, isLoading } = useQuery({
    queryKey: ['student', workspace?.id, id],
    queryFn: async () => {
      // In a real app we'd have a GET /workspaces/:wid/students/:id endpoint.
      // Since our backend plan lists list_students, we fetch the list and find.
      // Or we can just use the match/score-history/applications endpoints.
      const res = await api.get(`/workspaces/${workspace?.id}/students`, { params: { limit: 100 } });
      return res.data.data.find((s: any) => s.id === id);
    },
    enabled: !!workspace?.id && !!id,
  });

  if (isLoading) return <div className="flex h-32 items-center justify-center">{t('loading')}</div>;
  if (!student) return <div>Student not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/students">
          <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{student.name}</h1>
          <p className="text-neutral-500">{student.email}</p>
        </div>
        <div className="ml-auto flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-1.5 text-[13px] print:hidden"
            onClick={() => window.print()}
          >
            <FileText className="h-4 w-4" />
            Export PDF
          </Button>
          <Link href={`/dashboard/students/${student.id}/match`}>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Brain className="mr-2 h-4 w-4" />
              Run AI Match
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Academic Profile</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-neutral-500">GPA</p>
                <p className="text-lg font-semibold">{student.gpa ? `${student.gpa} / ${student.gpa_scale}` : 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-neutral-500">IELTS / TOEFL</p>
                <p className="text-lg font-semibold">
                  {student.ielts_score || 'N/A'} / {student.toefl_score || 'N/A'}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-sm font-medium text-neutral-500">Field of Study</p>
                <p className="text-md">{student.field_of_study || 'Undecided'}</p>
              </div>
              <div className="col-span-2">
                <p className="text-sm font-medium text-neutral-500">Degree Seeking</p>
                <p className="text-md capitalize">{student.degree_level_seeking}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Preferences & Budget</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-neutral-500 mb-2">Target Countries</p>
              <div className="flex flex-wrap gap-2">
                {student.target_countries?.length > 0 ? (
                  student.target_countries.map((c: string) => (
                    <Badge key={c} variant="secondary">{c}</Badge>
                  ))
                ) : (
                  <span className="text-sm text-neutral-500">None specified</span>
                )}
              </div>
            </div>
            <div className="pt-4 border-t">
              <p className="text-sm font-medium text-neutral-500">Max Budget (KRW)</p>
              <p className="text-lg font-semibold">
                {student.budget_range?.max_krw ? `₩${student.budget_range.max_krw.toLocaleString()}` : 'No limit specified'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Below we would map match-reports and applications */}
    </div>
  );
}
