import type { DashboardStats, Task, TaskPriority, TaskStatus } from '../types/task';

export const TASK_STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'Completed'];

export const TASK_PRIORITIES: TaskPriority[] = ['High', 'Medium', 'Low'];

export const DEFAULT_CATEGORIES: string[] = [
  'Work',
  'Engineering',
  'Design',
  'Marketing',
  'Personal',
  'Finance',
  'Operations',
  'General',
];

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isTaskOverdue(task: Task): boolean {
  if (!task.due_date || task.status === 'Completed') {
    return false;
  }
  return task.due_date < getTodayIsoDate();
}

export function computeDashboardStats(tasks: Task[]): DashboardStats {
  const total = tasks.length;
  let completed = 0;
  let todo = 0;
  let inProgress = 0;
  let overdue = 0;

  for (const task of tasks) {
    if (task.status === 'Completed') {
      completed += 1;
    } else if (task.status === 'In Progress') {
      inProgress += 1;
    } else {
      todo += 1;
    }
    if (isTaskOverdue(task)) {
      overdue += 1;
    }
  }

  const pending = todo + inProgress;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    total,
    completed,
    pending,
    todo,
    inProgress,
    overdue,
    completionRate,
  };
}

export function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return 'No due date';
  const [year, month, day] = dueDate.split('-').map(Number);
  if (!year || !month || !day) return dueDate;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
