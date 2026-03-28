'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import api from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { UniversityCard } from '@/components/university/university-card';
import { Search, Brain } from 'lucide-react';
import { useDebounce } from '@/hooks/use-debounce';
import { useAuthStore } from '@/lib/store';
import { useRouter } from '@/i18n/routing';

export default function UniversitiesPage() {
  const t = useTranslations('Common');
  const [searchTerm, setSearchTerm] = useState('');
  const [academicYear, setAcademicYear] = useState('2025-2026');
  
  const debouncedSearch = useDebounce(searchTerm, 500);

  const { data, isLoading } = useQuery({
    queryKey: ['universities', debouncedSearch, academicYear],
    queryFn: async () => {
      const res = await api.get('/universities', {
        params: { q: debouncedSearch, academic_year: academicYear, limit: 20 }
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
      // Redirect to the new (skeletal) profile so they can see it update
      router.push(`/dashboard/universities/${university_id}`);
    } catch (err: any) {
      console.error(err);
    } finally {
      setDiscovering(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="text-2xl font-bold">Universities</h1>
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-neutral-500" />
            <Input
              placeholder={t('search')}
              className="pl-9 w-full sm:w-[300px]"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select value={academicYear} onValueChange={(v) => setAcademicYear(v as string)}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Academic Year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2024-2025">2024-2025</SelectItem>
              <SelectItem value="2025-2026">2025-2026</SelectItem>
              <SelectItem value="2026-2027">2026-2027</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3].map(i => <div key={i} className="h-48 bg-neutral-100 rounded-xl animate-pulse" />)}
        </div>
      ) : data?.data?.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {data?.data?.map((uni: any) => (
            <UniversityCard key={uni.id} university={uni} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-24 bg-neutral-50/50 rounded-2xl border-2 border-dashed border-neutral-200">
           <div className="p-4 bg-white rounded-full shadow-sm mb-4">
             <Brain className="h-8 w-8 text-blue-600" />
           </div>
           <h3 className="text-lg font-semibold text-neutral-900">University not in database?</h3>
           <p className="text-neutral-500 mb-8 max-w-sm text-center">
             Our AI Agent can research "{searchTerm || 'any university'}" and extract hidden 2026 details like tuition, GPA cutoffs, and scholarships.
           </p>
           {searchTerm ? (
             <Button onClick={handleDiscover} disabled={discovering} className="bg-blue-600 hover:bg-blue-700 h-11 px-8">
               {discovering ? "Researching..." : `Research "${searchTerm}" with AI`}
             </Button>
           ) : (
             <p className="text-sm text-neutral-400 italic">Type a university name to start AI discovery...</p>
           )}
        </div>
      )}
    </div>
  );
}
