'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Users, Globe } from 'lucide-react';
import { Link } from '@/i18n/routing';

export function UniversityCard({ university }: { university: any }) {
  const { city, country } = university.location || {};
  
  return (
    <Link href={`/dashboard/universities/${university.id}`}>
      <Card className="h-full cursor-pointer transition-shadow hover:shadow-md">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-4">
            <CardTitle className="text-lg leading-tight text-blue-900">
              {university.name_en}
            </CardTitle>
            {university.rankings?.qs_rank && (
              <Badge variant="outline" className="shrink-0 bg-blue-50 text-blue-700">
                QS #{university.rankings.qs_rank}
              </Badge>
            )}
          </div>
          {university.name_ko && (
            <p className="text-sm text-neutral-500">{university.name_ko}</p>
          )}
        </CardHeader>
        <CardContent className="space-y-3 pb-6 text-sm text-neutral-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" />
            <span className="truncate">{city ? `${city}, ` : ''}{country || 'Location unknown'}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0" />
            <span>{university.acceptance_rate ? `${(university.acceptance_rate * 100).toFixed(0)}% Acceptance` : 'Acceptance N/A'}</span>
          </div>
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 shrink-0" />
            <span>{university.data_source === 'tavily' ? 'AI Extracted' : 'Manual Entry'}</span>
          </div>
          
          <div className="mt-4 flex flex-wrap gap-2">
            {university.avg_gpa && <Badge variant="secondary">Avg GPA: {university.avg_gpa}</Badge>}
            {university.avg_ielts && <Badge variant="secondary">Avg IELTS: {university.avg_ielts}</Badge>}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
