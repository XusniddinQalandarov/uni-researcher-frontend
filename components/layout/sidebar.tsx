'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { GraduationCap, Users, MessageSquare, Settings, Database } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/lib/store';

export function Sidebar() {
  const t = useTranslations('Navigation');
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);

  const isAdmin = user?.system_role === 'admin';

  const links = [
    { href: '/dashboard/universities', label: t('universities'), icon: GraduationCap },
    { href: '/dashboard/students', label: t('students'), icon: Users },
    { href: '/dashboard/inbox', label: t('inbox'), icon: MessageSquare },
    { href: '/dashboard/settings', label: t('settings'), icon: Settings },
  ];

  if (isAdmin) {
    links.push({ href: '/admin', label: t('admin'), icon: Database });
  }

  return (
    <div className="flex h-full w-64 flex-col border-r bg-white">
      <div className="flex h-14 items-center border-b px-4">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
          <GraduationCap className="h-6 w-6 text-blue-600" />
          <span className="text-xl">Uni-Researcher</span>
        </Link>
      </div>
      <div className="flex-1 overflow-auto py-4">
        <nav className="grid gap-1 px-2">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-neutral-100",
                  isActive ? "bg-blue-50 text-blue-700 hover:bg-blue-100" : "text-neutral-600"
                )}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
