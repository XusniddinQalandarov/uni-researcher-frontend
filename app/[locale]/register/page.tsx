'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/routing';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function RegisterPage() {
  const t = useTranslations();
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // 1. Register User & Create default Workspace
      await api.post('/auth/register', {
        email,
        password,
        owner_name: name,
        workspace_name: `${name}'s Workspace`
      });

      // 2. Login immediately
      const loginRes = await api.post('/auth/login', {
        email,
        password,
      });
      
      const { access_token } = loginRes.data;
      
      // 3. Fetch profile
      const meRes = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${access_token}` }
      });

      const meData = meRes.data;

      // 4. Fetch Workspace
      let activeWorkspace = null;
      if (meData.workspace_id) {
          const wsResponse = await api.get(`/workspaces/${meData.workspace_id}`, {
              headers: { Authorization: `Bearer ${access_token}` }
          });
          activeWorkspace = {
              ...wsResponse.data,
              role: meData.role
          };
      }
      
      setAuth(access_token, {
          id: meData.id,
          email: meData.email,
          name: meData.name,
          system_role: meData.is_platform_admin ? 'admin' : 'user'
      }, activeWorkspace);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail?.error || t('Common.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">{t('Common.register')}</CardTitle>
          <CardDescription>Create a new account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
               <Alert variant="destructive">
                 <AlertDescription>{error}</AlertDescription>
               </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="name">{t('Auth.name')}</Label>
              <Input 
                id="name" 
                type="text" 
                required 
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{t('Auth.email')}</Label>
              <Input 
                id="email" 
                type="email" 
                required 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t('Auth.password')}</Label>
              <Input 
                id="password" 
                type="password" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t('Common.loading') : t('Common.register')}
            </Button>
          </form>
        </CardContent>
        <CardFooter>
          <div className="text-sm text-center w-full text-neutral-500">
            {t('Auth.already_have_account')} <a href="/login" className="underline">{t('Common.login')}</a>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
