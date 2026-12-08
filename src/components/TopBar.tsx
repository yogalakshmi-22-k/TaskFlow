import { Menu, Moon, Plus, Sun } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import type { NavSection } from '../types/task';

interface TopBarProps {
  section: NavSection;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNewTask: () => void;
  onOpenMobileMenu: () => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  all: 'All Tasks',
  'my-tasks': 'My Tasks',
  completed: 'Completed Tasks',
  pending: 'Pending Tasks',
  overdue: 'Overdue Tasks',
  settings: 'Settings',
};

export function TopBar({
  section,
  theme,
  onToggleTheme,
  onNewTask,
  onOpenMobileMenu,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-slate-900/95">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-slate-400 sm:inline dark:text-slate-500">Workspace</span>
          <span className="hidden text-slate-300 sm:inline dark:text-slate-600">/</span>
          <h1 className="truncate font-display text-base font-semibold text-slate-900 sm:text-lg dark:text-slate-100">
            {SECTION_TITLES[section]}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onNewTask}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-600"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>New Task</span>
        </button>
      </div>
    </header>
  );
}
