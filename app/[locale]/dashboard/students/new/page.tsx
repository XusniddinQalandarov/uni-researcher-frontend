'use client';

import { useState } from 'react';
import { useRouter } from '@/i18n/routing';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft } from 'lucide-react';
import { Link } from '@/i18n/routing';

export default function NewStudentPage() {
  const t = useTranslations('Common');
  const router = useRouter();
  const workspace = useAuthStore((state) => state.workspace);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    gpa: '',
    gpa_scale: '4.0',
    ielts_score: '',
    toefl_score: '',
    field_of_study: '',
    degree_level_seeking: 'bachelor',
    target_countries: '',
    budget_max_krw: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace) return;
    
    setLoading(true);
    setError('');

    const payload = {
      name: formData.name,
      email: formData.email || null,
      gpa: formData.gpa ? parseFloat(formData.gpa) : null,
      gpa_scale: parseFloat(formData.gpa_scale),
      ielts_score: formData.ielts_score ? parseFloat(formData.ielts_score) : null,
      toefl_score: formData.toefl_score ? parseInt(formData.toefl_score) : null,
      field_of_study: formData.field_of_study,
      degree_level_seeking: formData.degree_level_seeking,
      target_countries: formData.target_countries ? formData.target_countries.split(',').map(s => s.trim()) : [],
      budget_range: formData.budget_max_krw ? { max_krw: parseInt(formData.budget_max_krw) } : {},
    };

    try {
      const res = await api.post(`/workspaces/${workspace.id}/students`, payload);
      router.push(`/dashboard/students/${res.data.id}`);
    } catch (err: any) {
      setError(err.response?.data?.detail?.error || 'Failed to create student');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/students">
          <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <h1 className="text-2xl font-bold">Add New Student</h1>
      </div>

      <Card>
        <CardHeader><CardTitle>Student Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && <div className="text-red-500 text-sm p-3 bg-red-50 rounded-md">{error}</div>}
            
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Full Name *</Label>
                <Input required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
              </div>
              
              <div className="space-y-2">
                <Label>Field of Study</Label>
                <Input placeholder="e.g. Computer Science" value={formData.field_of_study} onChange={(e) => setFormData({...formData, field_of_study: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label>Degree Level Seeking</Label>
                <Select value={formData.degree_level_seeking} onValueChange={(val) => setFormData({...formData, degree_level_seeking: val as string})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bachelor">Bachelor's</SelectItem>
                    <SelectItem value="master">Master's</SelectItem>
                    <SelectItem value="phd">PhD</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>GPA</Label>
                <div className="flex gap-2">
                  <Input type="number" step="0.01" className="w-2/3" value={formData.gpa} onChange={(e) => setFormData({...formData, gpa: e.target.value})} />
                  <span className="flex items-center text-neutral-500">/</span>
                  <Select value={formData.gpa_scale} onValueChange={(v) => setFormData({...formData, gpa_scale: v as string})}>
                    <SelectTrigger className="w-1/3"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="4.0">4.0</SelectItem>
                      <SelectItem value="4.5">4.5</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>IELTS Base Score</Label>
                  <Input type="number" step="0.5" value={formData.ielts_score} onChange={(e) => setFormData({...formData, ielts_score: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>TOEFL Score</Label>
                  <Input type="number" value={formData.toefl_score} onChange={(e) => setFormData({...formData, toefl_score: e.target.value})} />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Target Countries (Comma separated)</Label>
                <Input placeholder="e.g. South Korea, USA" value={formData.target_countries} onChange={(e) => setFormData({...formData, target_countries: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label>Max Budget (KRW)</Label>
                <Input type="number" placeholder="e.g. 20000000" value={formData.budget_max_krw} onChange={(e) => setFormData({...formData, budget_max_krw: e.target.value})} />
              </div>
            </div>

            <div className="flex justify-end gap-4 pt-4 border-t">
              <Link href="/dashboard/students">
                <Button type="button" variant="outline">{t('cancel')}</Button>
              </Link>
              <Button type="submit" disabled={loading}>{loading ? t('loading') : t('save')}</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
