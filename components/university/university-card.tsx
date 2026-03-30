'use client';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, BookOpen, Sparkles, TrendingUp } from 'lucide-react';
import { Link } from '@/i18n/routing';

export function UniversityCard({ university }: { university: any }) {
  const { city, country } = university.location || {};
  const programCount = university.programs?.length || 0;
  const COMPLETED_AI_SOURCES = ['tavily', 'tavily+pdf', 'pdf_upload'];
  const hasAIData = COMPLETED_AI_SOURCES.includes(university.data_source);

  return (
    <Link href={`/dashboard/universities/${university.id}`}>
      <Card className="group h-full cursor-pointer card-premium rounded-xl overflow-hidden">
        {/* Accent top bar */}
        <div className="h-[3px] bg-gradient-to-r from-primary/60 via-primary/30 to-transparent" />
        
        <CardHeader className="pb-2 pt-5 px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="text-[15px] font-semibold leading-snug text-foreground group-hover:text-primary transition-colors duration-200 truncate">
                {university.name_en}
              </h3>
              {university.name_ko && (
                <p className="text-xs text-muted-foreground mt-0.5 truncate">{university.name_ko}</p>
              )}
            </div>
            {university.rankings?.qs_rank && (
              <Badge variant="secondary" className="shrink-0 text-[10px] font-semibold bg-primary/[0.06] text-primary border-0 px-2 py-0.5">
                QS #{university.rankings.qs_rank}
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="px-5 pb-5 pt-1">
          <div className="space-y-2.5">
            {/* Location */}
            <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
              <span className="truncate">{city ? `${city}, ` : ''}{country || 'Location unknown'}</span>
            </div>

            {/* Programs count */}
            <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
              <span>{programCount} program{programCount !== 1 ? 's' : ''}</span>
            </div>

            {/* Data source */}
            {hasAIData && (
              <div className="flex items-center gap-2 text-[13px] text-primary/70">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span className="font-medium">AI Researched</span>
              </div>
            )}
          </div>

          {/* Stats row */}
          <div className="mt-4 pt-3.5 border-t border-border/40 flex items-center gap-3">
            {university.acceptance_rate ? (
              <div className="flex items-center gap-1.5 text-xs">
                <TrendingUp className="h-3 w-3 text-emerald-500" />
                <span className="font-medium text-foreground/80">
                  {(university.acceptance_rate * 100).toFixed(0)}%
                </span>
                <span className="text-muted-foreground">acceptance</span>
              </div>
            ) : null}
            {university.avg_gpa ? (
              <Badge variant="outline" className="text-[10px] px-2 py-0 h-5 border-border/50 text-muted-foreground font-medium">
                GPA {university.avg_gpa}
              </Badge>
            ) : null}
            {university.avg_ielts ? (
              <Badge variant="outline" className="text-[10px] px-2 py-0 h-5 border-border/50 text-muted-foreground font-medium">
                IELTS {university.avg_ielts}
              </Badge>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
