'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/routing';
import { GraduationCap, Users, MessageSquare, Settings, Database, BarChart2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/lib/store';
import { useUnreadCount } from '@/hooks/useUnreadCount';

export function Sidebar() {
  const t = useTranslations('Navigation');
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const unreadCount = useUnreadCount();

  const isAdmin = user?.system_role === 'admin';

  const links = [
    { href: '/dashboard/universities', label: t('universities'), icon: GraduationCap },
    { href: '/dashboard/students', label: t('students'), icon: Users },
    { href: '/dashboard/inbox', label: t('inbox'), icon: MessageSquare, badge: unreadCount },
    { href: '/dashboard/analytics', label: t('analytics'), icon: BarChart2 },
    { href: '/dashboard/settings', label: t('settings'), icon: Settings },
  ];

  if (isAdmin) {
    links.push({ href: '/admin', label: t('admin'), icon: Database });
  }

  return (
    <div className="flex h-full w-[260px] flex-col bg-[oklch(0.17_0.015_260)] text-[oklch(0.82_0.01_260)]">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 px-5 border-b border-white/[0.06]">
        <Link href="/dashboard" className="flex items-center gap-2.5 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[oklch(0.52_0.18_265)] shadow-[0_0_12px_oklch(0.52_0.18_265_/_0.3)] transition-shadow group-hover:shadow-[0_0_20px_oklch(0.52_0.18_265_/_0.45)]">
            <GraduationCap className="h-4.5 w-4.5 text-white" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-white">
            UniDesk
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-auto py-5 px-3 premium-scrollbar">
        <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-white/30">
          Menu
        </p>
        <nav className="grid gap-0.5">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = pathname.startsWith(link.href);
            const badge = 'badge' in link ? (link.badge ?? 0) : 0;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-200",
                  isActive
                    ? "bg-white/[0.08] text-white"
                    : "text-white/50 hover:bg-white/[0.04] hover:text-white/80"
                )}
              >
                {isActive && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-[oklch(0.62_0.19_265)] shadow-[0_0_8px_oklch(0.62_0.19_265_/_0.5)]" />
                )}
                <div className="relative">
                  <Icon className={cn(
                    "h-[18px] w-[18px] transition-colors duration-200",
                    isActive ? "text-[oklch(0.72_0.15_265)]" : "text-white/35 group-hover:text-white/60"
                  )} />
                  {badge > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white leading-none">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </div>
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-white/[0.06]">
        <div className="flex items-center gap-2 text-[11px] text-white/25">
          <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-subtle-pulse" />
          <span>System Online</span>
        </div>
      </div>
    </div>
  );
}
