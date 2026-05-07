'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/routing';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function LoginPage() {
  const t = useTranslations();
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const disableAuth = process.env.NEXT_PUBLIC_DISABLE_AUTH !== 'false';
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (disableAuth) {
      router.replace('/dashboard');
    }
  }, [disableAuth, router]);

  if (disableAuth) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (disableAuth) {
      router.replace('/dashboard');
      return;
    }
    setError('');
    setLoading(true);

    try {
      // Create FormData to match OAuth2PasswordRequestForm
      const response = await api.post('/auth/login', {
        email,
        password,
      });
      
      const { access_token } = response.data;
      
      // Fetch user profile to get workspace_id & role
      const meResponse = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${access_token}` }
      });

      const meData = meResponse.data;
      
      let activeWorkspace = null;
      if (meData.workspace_id) {
          // Fetch the full workspace object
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
          <CardTitle className="text-2xl">{t('Common.login')}</CardTitle>
          <CardDescription>Enter your email below to login to your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
               <Alert variant="destructive">
                 <AlertDescription>{error}</AlertDescription>
               </Alert>
            )}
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
              {loading ? t('Common.loading') : t('Common.login')}
            </Button>
          </form>
        </CardContent>
        <CardFooter>
          <div className="text-sm text-center w-full text-neutral-500">
            {t('Auth.dont_have_account')} <a href="/register" className="underline">{t('Common.register')}</a>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
