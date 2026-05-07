'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import api from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { UniversityCard } from '@/components/university/university-card';
import { CompareDrawer } from '@/components/university/CompareDrawer';
import { Search, Sparkles, GraduationCap, GitCompareArrows, X } from 'lucide-react';
import { useDebounce } from '@/hooks/use-debounce';
import { useAuthStore } from '@/lib/store';
import { useRouter } from '@/i18n/routing';

export default function UniversitiesPage() {
  const t = useTranslations('Common');
  const [searchTerm, setSearchTerm] = useState('');
  const [academicYear, setAcademicYear] = useState('all');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(searchTerm, 500);

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareMode, setCompareMode] = useState(false);
  const [showCompare, setShowCompare] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, academicYear]);

  const { data, isLoading } = useQuery({
    queryKey: ['universities', debouncedSearch, academicYear, page],
    queryFn: async () => {
      const params: Record<string, string | number | undefined> = {
        q: debouncedSearch || undefined,
        academic_year: academicYear === 'all' ? undefined : academicYear,
        page,
        limit: 20,
      };
      const res = await api.get('/universities', {
        params,
      });
      return res.data;
    }
  });

  const { workspace } = useAuthStore();
  const router = useRouter();
  const [discovering, setDiscovering] = useState(false);

  const handleDiscover = async () => {
    if (!searchTerm || !workspace) return;
    setDiscovering(true);
    try {
      const res = await api.post(`/workspaces/${workspace.id}/universities/discover`, null, {
        params: { university_name: searchTerm }
      });
      const { university_id } = res.data;
      router.push(`/dashboard/universities/${university_id}`);
    } catch (err: any) {
      console.error(err);
    } finally {
      setDiscovering(false);
    }
  };

  const toggleCompareSelect = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev; // max 3
      return [...prev, id];
    });
  };

  const allUniversities: any[] = data?.data ?? [];
  const total = data?.total ?? 0;
  const limit = data?.limit ?? 20;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const compareUniversities = allUniversities.filter((u) => compareIds.includes(u.id));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Universities</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Search and manage university profiles with AI-powered research
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50 transition-colors group-focus-within:text-primary" />
            <Input
              placeholder={t('search')}
              className="pl-9 w-full sm:w-[280px] h-9 text-[13px] bg-card border-border/60 shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select value={academicYear} onValueChange={(v) => setAcademicYear(v as string)}>
            <SelectTrigger className="w-[140px] h-9 text-[13px] bg-card border-border/60 shadow-sm">
              <SelectValue placeholder="Academic Year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Years</SelectItem>
              <SelectItem value="2024-2025">2024-2025</SelectItem>
              <SelectItem value="2025-2026">2025-2026</SelectItem>
              <SelectItem value="2026">2026</SelectItem>
              <SelectItem value="2026-2027">2026-2027</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant={compareMode ? 'default' : 'outline'}
            size="sm"
            className="h-9 gap-1.5 text-[13px]"
            onClick={() => { setCompareMode((v) => !v); setCompareIds([]); }}
          >
            <GitCompareArrows className="h-4 w-4" />
            {compareMode ? 'Exit Compare' : 'Compare'}
          </Button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 stagger-children">
          {[1,2,3].map(i => (
            <div key={i} className="h-52 rounded-xl bg-muted/40 animate-shimmer" />
          ))}
        </div>
      ) : allUniversities.length > 0 ? (
        <div className="space-y-4">
          <div className="relative grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 stagger-children">
            {allUniversities.map((uni: any) => (
              <UniversityCard
                key={uni.id}
                university={uni}
                compareMode={compareMode}
                selected={compareIds.includes(uni.id)}
                onToggleSelect={toggleCompareSelect}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-border/50 bg-card px-4 py-3">
              <p className="text-xs text-muted-foreground">
                Showing page {page} of {totalPages} ({total} universities)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 rounded-2xl border border-dashed border-border/60 bg-gradient-to-b from-muted/20 to-muted/40">
          <div className="relative mb-5">
            <div className="absolute inset-0 rounded-full bg-primary/10 blur-xl scale-150" />
            <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-card shadow-sm border border-border/40">
              <GraduationCap className="h-7 w-7 text-primary" />
            </div>
          </div>
          <h3 className="text-lg font-semibold text-foreground tracking-tight">University not in database?</h3>
          <p className="text-sm text-muted-foreground mt-1.5 mb-7 max-w-sm text-center leading-relaxed">
            Our AI agent can research &ldquo;{searchTerm || 'any university'}&rdquo; and extract admissions data, tuition, GPA requirements, and scholarships.
          </p>
          {searchTerm ? (
            <Button onClick={handleDiscover} disabled={discovering} className="h-10 px-6 gap-2 text-[13px] font-medium">
              <Sparkles className="h-4 w-4" />
              {discovering ? 'Researching...' : `Research "${searchTerm}" with AI`}
            </Button>
          ) : (
            <p className="text-xs text-muted-foreground/60 italic">Type a university name to start AI discovery...</p>
          )}
        </div>
      )}

      {/* Compare sticky bar */}
      {compareMode && compareIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 rounded-2xl border border-border/60 bg-card px-5 py-3 shadow-[0_8px_32px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.45)] z-40">
          <span className="text-sm font-medium text-foreground">
            {compareIds.length} / 3 selected
          </span>
          <Button
            size="sm"
            className="h-8 text-xs gap-1.5"
            disabled={compareIds.length < 2}
            onClick={() => setShowCompare(true)}
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            Compare Now
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setCompareIds([])}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {showCompare && (
        <CompareDrawer
          universities={compareUniversities}
          onClose={() => setShowCompare(false)}
          onRemove={(id) => {
            const next = compareIds.filter((x) => x !== id);
            setCompareIds(next);
            if (next.length < 2) setShowCompare(false);
          }}
        />
      )}
    </div>
  );
}
