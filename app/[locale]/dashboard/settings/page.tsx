'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function SettingsPage() {
  const t = useTranslations('Navigation');
  const { user, workspace } = useAuthStore();

  const [language, setLanguage] = useState<string>(
    (workspace as any)?.settings?.language ?? 'en'
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!workspace?.id) return;
    setSaving(true);
    try {
      await api.patch(`/workspaces/${workspace.id}/settings`, { language });
      toast.success('Settings saved.');
    } catch (err: any) {
      toast.error(err.response?.data?.detail?.error || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">{t('settings')}</h1>

      <Card>
        <CardHeader>
          <CardTitle>Workspace Profile</CardTitle>
          <CardDescription>Manage your consulting firm&apos;s workspace settings.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Workspace Name</Label>
            <Input value={workspace?.name ?? ''} readOnly className="bg-neutral-50" />
          </div>
          <div className="space-y-2">
            <Label>Plan</Label>
            <Input value={workspace?.plan ?? 'free'} readOnly className="bg-neutral-50 capitalize" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="language">Default Report Language</Label>
            <Select value={language} onValueChange={(v) => v && setLanguage(v)}>
              <SelectTrigger id="language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="ko">Korean (한국어)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>User Account</CardTitle>
          <CardDescription>Your personal profile information.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Full Name</Label>
            <Input value={user?.name ?? ''} readOnly className="bg-neutral-50" />
          </div>
          <div className="space-y-2">
            <Label>Email Address</Label>
            <Input value={user?.email ?? ''} readOnly className="bg-neutral-50" />
          </div>
          <p className="text-sm text-neutral-500">To update your name or password, contact your workspace administrator.</p>
        </CardContent>
      </Card>
    </div>
  );
}
