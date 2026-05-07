'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from '@/i18n/routing';
import { useAuthStore } from '@/lib/store';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const disableAuth = process.env.NEXT_PUBLIC_DISABLE_AUTH !== 'false';
  const router = useRouter();
  const pathname = usePathname();
  const token = useAuthStore((state) => state.token);
  const hydrated = useAuthStore((state) => state.hydrated);

  useEffect(() => {
    if (!disableAuth && hydrated && !token) {
      router.push('/login');
    }
  }, [disableAuth, hydrated, token, router]);

  if (!disableAuth && (!hydrated || !token)) {
    return null;
  }

  // usePathname from @/i18n/routing returns path WITHOUT locale prefix (e.g. /dashboard/...),
  // so matching /dashboard/inbox/conversations correctly excludes the settings sub-route.
  const isInbox = pathname.startsWith('/dashboard/inbox/conversations');

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main
          className={
            isInbox
              ? 'flex flex-1 flex-col overflow-hidden'
              : 'flex-1 overflow-y-auto p-6 premium-scrollbar'
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
}
