// app/[locale]/dashboard/analytics/page.tsx
'use client';

import { type ComponentType } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import { listConversations } from '@/lib/inboxApi';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, GraduationCap, MessageSquare, Sparkles, TrendingUp } from 'lucide-react';

const STAGES = [
  { id: 'inquiry', label: 'Inquiry', color: 'bg-gray-400' },
  { id: 'profiled', label: 'Profiled', color: 'bg-blue-500' },
  { id: 'matched', label: 'Matched', color: 'bg-purple-500' },
  { id: 'applied', label: 'Applied', color: 'bg-yellow-500' },
  { id: 'enrolled', label: 'Enrolled', color: 'bg-green-500' },
];

function StatCard({ label, value, icon: Icon, sub }: { label: string; value: string | number; icon: ComponentType<{ className?: string }>; sub?: string }) {
  return (
    <Card className="card-premium rounded-xl">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">{label}</p>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/[0.06]">
            <Icon className="h-4 w-4 text-primary/70" />
          </div>
        </div>
        <p className="text-3xl font-bold tracking-tight text-foreground">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </CardContent>
    </Card>
  );
}

export default function AnalyticsPage() {
  const workspace = useAuthStore((state) => state.workspace);
  const workspaceId = workspace?.id;

  const { data: studentsData } = useQuery({
    queryKey: ['students', workspaceId, 1],
    queryFn: async () => {
      const res = await api.get(`/workspaces/${workspaceId}/students`, { params: { limit: 100 } });
      return res.data;
    },
    enabled: !!workspaceId,
  });

  const { data: conversations = [] } = useQuery({
    queryKey: ['inbox-conversations', workspaceId, null],
    queryFn: () => listConversations(workspaceId!, {}),
    enabled: !!workspaceId,
  });

  const { data: universitiesData } = useQuery({
    queryKey: ['universities', '', '2025-2026'],
    queryFn: async () => {
      const res = await api.get('/universities', { params: { limit: 1 } });
      return res.data;
    },
  });

  const totalStudents = studentsData?.total ?? 0;
  const totalConversations = conversations.length;
  const unreadCount = conversations.filter((c) => !c.is_read).length;
  const totalUniversities = universitiesData?.total ?? 0;

  const conversationsByStage = conversations.reduce<Record<string, number>>((acc, c) => {
    if (c.stage) acc[c.stage] = (acc[c.stage] ?? 0) + 1;
    return acc;
  }, {});
  const stageCounts = STAGES.map((s) => ({
    ...s,
    count: conversationsByStage[s.id] ?? 0,
  }));
  const maxCount = Math.max(...stageCounts.map((s) => s.count), 1);

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">Overview of your workspace activity</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4 stagger-children">
        <StatCard label="Total Students" value={totalStudents} icon={Users} sub="in this workspace" />
        <StatCard label="Conversations" value={totalConversations} icon={MessageSquare} sub={`${unreadCount} unread`} />
        <StatCard label="Universities" value={totalUniversities} icon={GraduationCap} sub="in database" />
        <StatCard
          label="Enrolled"
          value={stageCounts.find((s) => s.id === 'enrolled')?.count ?? 0}
          icon={TrendingUp}
          sub="total enrolled students"
        />
      </div>

      {/* Pipeline funnel */}
      <Card className="card-premium rounded-xl">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
            <Sparkles className="h-4 w-4 text-primary/60" />
            Student Pipeline Funnel
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {stageCounts.map((stage) => (
            <div key={stage.id} className="flex items-center gap-4">
              <div className="w-20 text-[12px] font-medium text-muted-foreground text-right shrink-0">
                {stage.label}
              </div>
              <div className="flex-1 h-8 rounded-lg bg-muted/40 overflow-hidden">
                <div
                  className={`h-full rounded-lg transition-all duration-700 flex items-center justify-end pr-3 ${stage.color}`}
                  style={{ width: `${Math.max((stage.count / maxCount) * 100, stage.count > 0 ? 8 : 0)}%` }}
                >
                  {stage.count > 0 && (
                    <span className="text-[11px] font-bold text-white">{stage.count}</span>
                  )}
                </div>
              </div>
              <div className="w-8 text-[12px] font-semibold text-foreground/70 shrink-0">
                {stage.count === 0 && <span className="text-muted-foreground/40">0</span>}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Conversion rates */}
      <Card className="card-premium rounded-xl">
        <CardHeader className="pb-3">
          <CardTitle className="text-[15px] font-semibold">Conversion Rates</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {STAGES.slice(1).map((stage, i) => {
              const prev = stageCounts[i];
              const curr = stageCounts[i + 1];
              const rate = prev.count > 0 ? Math.round((curr.count / prev.count) * 100) : 0;
              return (
                <div key={stage.id} className="p-3 rounded-lg bg-muted/30 border border-border/30">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70 mb-1">
                    {prev.label} → {curr.label}
                  </p>
                  <p className="text-2xl font-bold text-foreground">{rate}%</p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
