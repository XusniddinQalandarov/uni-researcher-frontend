'use client';

import { useAuthStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/routing';
import { LogOut, ChevronDown, Sun, Moon } from 'lucide-react';

export function Header() {
  const t = useTranslations('Common');
  const router = useRouter();
  const { user, workspace, logout } = useAuthStore();
  const { theme, toggleTheme } = useTheme();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <header className="flex h-14 items-center justify-between border-b border-border/50 bg-white/80 dark:bg-background/80 backdrop-blur-md px-6">
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-foreground/70 tracking-tight">
          {workspace?.name}
        </span>
        <span className="rounded-full bg-primary/[0.08] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
          {workspace?.plan}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full text-foreground/50 hover:text-foreground"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-full px-1 py-1 pr-2 hover:bg-muted/50 transition-colors duration-200 outline-none">
            <Avatar className="h-7 w-7 border border-border/50">
              <AvatarFallback className="bg-primary/[0.08] text-primary text-xs font-semibold">
                {user?.name?.[0]?.toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="text-[13px] font-medium text-foreground/80 hidden sm:inline">
              {user?.name}
            </span>
            <ChevronDown className="h-3 w-3 text-foreground/30" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 p-1.5">
            <div className="px-2.5 py-2">
              <p className="text-sm font-medium">{user?.name}</p>
              <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-destructive cursor-pointer gap-2 text-[13px]"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('logout')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
