'use client';

import { useTranslations } from 'next-intl';
import { useAuthStore } from '@/lib/store';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { GraduationCap, Users, Brain } from 'lucide-react';
import { Link } from '@/i18n/routing';

export default function DashboardPage() {
  const t = useTranslations('Common');
  const user = useAuthStore((state) => state.user);
  const workspace = useAuthStore((state) => state.workspace);

  const stats = [
    { title: 'Universities', value: '250+', icon: GraduationCap, href: '/dashboard/universities' },
    { title: 'Managed Students', value: '12', icon: Users, href: '/dashboard/students' },
    { title: 'AI Match Reports', value: '45', icon: Brain, href: '/dashboard/students' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">University Consultant Workspace</h1>
        <p className="text-neutral-500">
          Logged in as <span className="font-semibold text-black">{user?.name}</span> • <span className="text-indigo-600 font-medium">Head Consultant</span>
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-blue-600 text-white border-none shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5" />
              University Searcher
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-blue-100 mb-4">Browse 250+ universities with AI-extracted 2026 data.</p>
            <Link href="/dashboard/universities">
              <Button variant="secondary" className="w-full">Open Searcher</Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-white border-2 border-indigo-100 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-indigo-900">
              <Brain className="h-5 w-5 text-indigo-600" />
              AI Student Matcher
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-neutral-500 mb-4">Run matching logic for your clients to find safety/reach schools.</p>
            <Link href="/dashboard/students">
              <Button className="w-full bg-indigo-600 hover:bg-indigo-700">Go to Students</Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-white border-2 border-neutral-100 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-900">
              <Users className="h-5 w-5 text-blue-600" />
              Client Pipeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-neutral-500 mb-4">You have 12 active students requiring match reports this week.</p>
            <Link href="/dashboard/students/new">
              <Button variant="outline" className="w-full">Add New Student</Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3].map((_, i) => (
                <div key={i} className="flex items-center gap-4 text-sm">
                  <div className="h-2 w-2 rounded-full bg-blue-500" />
                  <div className="flex-1">
                     <p className="font-medium">Ran AI Match for "John Doe"</p>
                     <p className="text-xs text-neutral-500">2 hours ago</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        
        <Card className="col-span-1 border-blue-100 bg-blue-50/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-blue-600" />
              AI Search Tip
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Did you know? You can request a "Refresh" on any university profile to have our AI agent scrape the latest 2026 tuition and program details from their official website.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
