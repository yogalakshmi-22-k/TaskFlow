import type { TaskPriority, TaskStatus } from '../types/task';

export const STATUS_STYLES: Record<
  TaskStatus,
  { text: string; dot: string; surface: string }
> = {
  'To Do': {
    text: 'text-slate-600 dark:text-slate-300',
    dot: 'bg-slate-400 dark:bg-slate-500',
    surface: 'bg-slate-100 dark:bg-slate-800/80',
  },
  'In Progress': {
    text: 'text-blue-700 dark:text-blue-300',
    dot: 'bg-blue-600 dark:bg-blue-400',
    surface: 'bg-blue-50 dark:bg-blue-950/60',
  },
  Completed: {
    text: 'text-emerald-700 dark:text-emerald-300',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
    surface: 'bg-emerald-50 dark:bg-emerald-950/60',
  },
};

export const PRIORITY_STYLES: Record<
  TaskPriority,
  { text: string; indicator: string }
> = {
  High: {
    text: 'text-rose-700 dark:text-rose-400 font-medium',
    indicator: 'bg-rose-600 dark:bg-rose-400',
  },
  Medium: {
    text: 'text-amber-700 dark:text-amber-400 font-medium',
    indicator: 'bg-amber-500 dark:bg-amber-400',
  },
  Low: {
    text: 'text-indigo-700 dark:text-indigo-300 font-medium',
    indicator: 'bg-indigo-500 dark:bg-indigo-400',
  },
};
