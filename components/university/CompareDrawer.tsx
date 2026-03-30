// components/university/CompareDrawer.tsx
'use client';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { X, MapPin, GraduationCap } from 'lucide-react';

interface University {
  id: string;
  name_en: string;
  name_ko?: string;
  location?: { city?: string; country?: string };
  rankings?: { qs_rank?: number };
  acceptance_rate?: number;
  avg_gpa?: number;
  avg_ielts?: number;
  programs?: any[];
  admissions_data?: { acceptance_rate_range?: string; gpa_25th?: number; gpa_75th?: number };
  financials_data?: { tuition_by_program?: Array<{ program: string; annual_usd: number }> };
}

interface CompareDrawerProps {
  universities: University[];
  onClose: () => void;
  onRemove: (id: string) => void;
}

function StatRow({ label, values }: { label: string; values: (string | number | undefined)[] }) {
  return (
    <div className="grid border-b border-border/30 last:border-0" style={{ gridTemplateColumns: `140px repeat(${values.length}, 1fr)` }}>
      <div className="py-3 pr-4 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70 flex items-center">
        {label}
      </div>
      {values.map((v, i) => (
        <div key={i} className="py-3 px-2 text-[13px] font-medium text-foreground border-l border-border/20">
          {v ?? <span className="text-muted-foreground/40">—</span>}
        </div>
      ))}
    </div>
  );
}

export function CompareDrawer({ universities, onClose, onRemove }: CompareDrawerProps) {
  if (universities.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-sm animate-fade-in">
      <div className="flex h-14 items-center justify-between border-b border-border/50 px-6">
        <div className="flex items-center gap-3">
          <GraduationCap className="h-5 w-5 text-primary" />
          <h2 className="text-base font-semibold">University Comparison</h2>
          <Badge variant="secondary" className="text-[10px]">{universities.length} selected</Badge>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-5 w-5" />
        </Button>
      </div>

      <div className="flex-1 overflow-auto p-6 premium-scrollbar">
        {/* University headers */}
        <div className="grid mb-6" style={{ gridTemplateColumns: `140px repeat(${universities.length}, 1fr)` }}>
          <div />
          {universities.map((uni) => (
            <div key={uni.id} className="px-2 relative">
              <Button
                variant="ghost"
                size="icon"
                className="absolute -top-1 right-1 h-6 w-6 text-muted-foreground hover:text-destructive"
                onClick={() => onRemove(uni.id)}
              >
                <X className="h-3 w-3" />
              </Button>
              <h3 className="text-[15px] font-bold text-foreground pr-6">{uni.name_en}</h3>
              {uni.name_ko && <p className="text-xs text-muted-foreground">{uni.name_ko}</p>}
              <div className="flex items-center gap-1 mt-1 text-[12px] text-muted-foreground">
                <MapPin className="h-3 w-3" />
                {uni.location?.city && `${uni.location.city}, `}{uni.location?.country ?? 'Unknown'}
              </div>
            </div>
          ))}
        </div>

        {/* Comparison rows */}
        <div className="rounded-xl border border-border/40 overflow-hidden bg-white">
          <StatRow
            label="QS Rank"
            values={universities.map((u) => u.rankings?.qs_rank ? `#${u.rankings.qs_rank}` : undefined)}
          />
          <StatRow
            label="Acceptance Rate"
            values={universities.map((u) =>
              u.admissions_data?.acceptance_rate_range ??
              (u.acceptance_rate ? `${(u.acceptance_rate * 100).toFixed(0)}%` : undefined)
            )}
          />
          <StatRow
            label="GPA Range"
            values={universities.map((u) =>
              u.admissions_data?.gpa_25th || u.admissions_data?.gpa_75th
                ? `${u.admissions_data.gpa_25th ?? '?'} – ${u.admissions_data.gpa_75th ?? '?'}`
                : u.avg_gpa ? String(u.avg_gpa) : undefined
            )}
          />
          <StatRow
            label="Avg IELTS"
            values={universities.map((u) => u.avg_ielts ? String(u.avg_ielts) : undefined)}
          />
          <StatRow
            label="Programs"
            values={universities.map((u) => u.programs?.length ? `${u.programs.length} programs` : undefined)}
          />
          <StatRow
            label="Location"
            values={universities.map((u) => u.location?.country)}
          />
        </div>
      </div>
    </div>
  );
}
