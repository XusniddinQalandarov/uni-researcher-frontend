'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from '@/i18n/routing';
import { useAuthStore } from '@/lib/store';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const token = useAuthStore((state) => state.token);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!token) {
      router.push('/login');
    }
  }, [token, router]);

  if (!mounted || !token) {
    return null;
  }

  // Inbox needs full-height layout without padding/scroll wrapping
  const isInbox = pathname.startsWith('/dashboard/inbox');

  return (
    <div className="flex h-screen overflow-hidden bg-background">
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
