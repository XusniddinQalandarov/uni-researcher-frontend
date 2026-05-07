'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GraduationCap, Users, Brain, MessageSquare, Plus } from 'lucide-react';
import { Link } from '@/i18n/routing';

interface UniversitiesResponse {
  data: Array<{ id: string; name_en: string }>;
  total: number;
  page: number;
  limit: number;
}

interface StudentsResponse {
  data: Array<{ id: string; name: string; created_at?: string }>;
  total: number;
  page: number;
  limit: number;
}

interface ConversationSummary {
  id: string;
  student_name?: string;
  student_username?: string;
  stage?: string;
  last_message_text?: string;
}

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const workspace = useAuthStore((state) => state.workspace);

  const universitiesQuery = useQuery({
    queryKey: ['dashboard-universities-count'],
    queryFn: async () => {
      const res = await api.get<UniversitiesResponse>('/universities', {
        params: { limit: 1 },
      });
      return res.data;
    },
  });

  const studentsQuery = useQuery({
    queryKey: ['dashboard-students', workspace?.id],
    enabled: !!workspace?.id,
    queryFn: async () => {
      const res = await api.get<StudentsResponse>(`/workspaces/${workspace?.id}/students`, {
        params: { page: 1, limit: 5 },
      });
      return res.data;
    },
  });

  const inboxQuery = useQuery({
    queryKey: ['dashboard-inbox', workspace?.id],
    enabled: !!workspace?.id,
    queryFn: async () => {
      const res = await api.get<ConversationSummary[]>(`/workspaces/${workspace?.id}/inbox/conversations`);
      return res.data;
    },
  });

  const stats = useMemo(
    () => [
      {
        title: 'Universities',
        value: universitiesQuery.data?.total ?? 0,
        subtitle: 'Korean university profiles in database',
        icon: GraduationCap,
        href: '/dashboard/universities',
        cta: 'Browse Universities',
      },
      {
        title: 'Managed Students',
        value: studentsQuery.data?.total ?? 0,
        subtitle: 'Students linked to this workspace',
        icon: Users,
        href: '/dashboard/students',
        cta: 'Open Students',
      },
      {
        title: 'Inbox Conversations',
        value: inboxQuery.data?.length ?? 0,
        subtitle: 'Active Telegram inquiry conversations',
        icon: MessageSquare,
        href: '/dashboard/inbox',
        cta: 'Open Inbox',
      },
    ],
    [universitiesQuery.data?.total, studentsQuery.data?.total, inboxQuery.data?.length]
  );

  const recentStudents = studentsQuery.data?.data ?? [];
  const recentConversations = inboxQuery.data?.slice(0, 5) ?? [];
  const isLoading = universitiesQuery.isLoading || studentsQuery.isLoading || inboxQuery.isLoading;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Workspace Dashboard</h1>
        <p className="text-muted-foreground">
          Logged in as <span className="font-semibold text-foreground">{user?.name}</span>
          {workspace?.name ? ` • ${workspace.name}` : ''}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.title} className="card-premium rounded-xl">
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2 text-[15px]">
                  <span className="inline-flex items-center gap-2">
                    <Icon className="h-4 w-4 text-primary" />
                    {s.title}
                  </span>
                  <span className="text-2xl font-bold tracking-tight">{isLoading ? '…' : s.value}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">{s.subtitle}</p>
                <Link href={s.href}>
                  <Button className="w-full" variant="outline">{s.cta}</Button>
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Recent Students</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentStudents.length ? recentStudents.map((s) => (
                <div key={s.id} className="flex items-center gap-4 text-sm">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <div className="flex-1">
                     <p className="font-medium">{s.name}</p>
                     <p className="text-xs text-muted-foreground">{s.created_at ? new Date(s.created_at).toLocaleDateString() : 'No date'}</p>
                  </div>
                </div>
              )) : (
                <p className="text-sm text-muted-foreground">No students yet in this workspace.</p>
              )}
            </div>
            <div className="mt-5">
              <Link href="/dashboard/students/new">
                <Button className="w-full gap-2"><Plus className="h-4 w-4" />Add New Student</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
        
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              Recent Inbox Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentConversations.length ? recentConversations.map((c) => (
                <div key={c.id} className="rounded-lg border border-border/50 p-3">
                  <p className="text-sm font-medium text-foreground">{c.student_name || c.student_username || 'Unknown student'}</p>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{c.last_message_text || 'No recent messages'}</p>
                </div>
              )) : (
                <p className="text-sm text-muted-foreground">No inbox conversations yet.</p>
              )}
            </div>
            <div className="mt-5">
              <Link href="/dashboard/inbox">
                <Button className="w-full" variant="outline">Open Inbox</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
