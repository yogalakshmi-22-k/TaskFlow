import { useMemo } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { ProgressChart } from '../components/ProgressChart';
import { formatDueDate, isTaskOverdue } from '../database/config';
import { PRIORITY_STYLES } from '../styles/theme';
import type { DashboardStats, NavSection, Task, TaskStatus, User } from '../types/task';

interface DashboardPageProps {
  user: User;
  tasks: Task[];
  stats: DashboardStats;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onNavigate: (section: NavSection) => void;
  onNewTask: () => void;
  onViewTask: (task: Task) => void;
  onToggleStatus: (task: Task, nextStatus: TaskStatus) => void;
}

export function DashboardPage({
  user,
  tasks,
  stats,
  isLoading,
  error,
  onRetry,
  onNavigate,
  onNewTask,
  onViewTask,
  onToggleStatus,
}: DashboardPageProps) {
  const recentTasks = useMemo(() => tasks.slice(0, 5), [tasks]);

  const upcomingDeadlines = useMemo(() => {
    return tasks
      .filter((t) => t.status !== 'Completed' && Boolean(t.due_date))
      .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''))
      .slice(0, 5);
  }, [tasks]);

  const firstName = user.name.split(' ')[0] || user.name;

  if (isLoading && tasks.length === 0) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Welcome back, {firstName}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Here is your live task overview, completion progress, and upcoming deadlines.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewTask}
          className="inline-flex min-h-10 items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 sm:self-auto dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Plus className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <span>Add Task</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* 6 KPI Summary Cards */}
      <section aria-label="Task statistics" className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <button
          type="button"
          onClick={() => onNavigate('all')}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Tasks</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {stats.total}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('completed')}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {stats.completed}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('pending')}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {stats.pending}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('my-tasks')}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">In Progress</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
            {stats.inProgress}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('overdue')}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-rose-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-rose-700"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Overdue</p>
          <p
            className={`mt-2 font-display text-2xl font-bold tabular-nums ${
              stats.overdue > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {stats.overdue}
          </p>
        </button>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completion</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
            {stats.completionRate}%
          </p>
        </div>
      </section>

      {tasks.length === 0 ? (
        <EmptyState
          title="No tasks created yet"
          description="Create your first task to start tracking priorities, deadlines, and completion progress."
          actionLabel="Create First Task"
          onAction={onNewTask}
        />
      ) : (
        <>
          {/* Progress Chart */}
          <ProgressChart stats={stats} tasks={tasks} />

          {/* Recent Tasks & Upcoming Deadlines */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recent Tasks */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Recent Tasks
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Latest tasks added to your workspace
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('all')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                >
                  <span>View all</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentTasks.map((task) => {
                  const priorityStyle = PRIORITY_STYLES[task.priority];
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 py-3.5"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleStatus(
                              task,
                              task.status === 'Completed' ? 'To Do' : 'Completed'
                            )
                          }
                          className="shrink-0 text-slate-400 hover:text-indigo-600 dark:text-slate-500 dark:hover:text-indigo-400"
                          aria-label={
                            task.status === 'Completed'
                              ? 'Mark as To Do'
                              : 'Mark as Completed'
                          }
                        >
                          {task.status === 'Completed' ? (
                            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
                          ) : task.status === 'In Progress' ? (
                            <Clock className="h-4.5 w-4.5 text-blue-600 dark:text-blue-400" />
                          ) : (
                            <Circle className="h-4.5 w-4.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onViewTask(task)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p
                            className={`truncate text-sm font-medium ${
                              task.status === 'Completed'
                                ? 'text-slate-400 line-through dark:text-slate-500'
                                : 'text-slate-900 hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-400'
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {task.category} · <span className={priorityStyle.text}>{task.priority}</span> ·{' '}
                            {task.status}
                          </p>
                        </button>
                      </div>
                      <span className="shrink-0 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {formatDueDate(task.due_date)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Upcoming Deadlines */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Upcoming Deadlines
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Pending tasks ordered by nearest due date
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('overdue')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                >
                  <span>Overdue</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {upcomingDeadlines.length === 0 ? (
                <div className="py-10 text-center">
                  <Calendar className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-500" />
                  <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                    No upcoming deadlines
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Add due dates to your active tasks to see them scheduled here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {upcomingDeadlines.map((task) => {
                    const overdue = isTaskOverdue(task);
                    const priorityStyle = PRIORITY_STYLES[task.priority];
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => onViewTask(task)}
                        className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {task.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {task.category} ·{' '}
                            <span className={priorityStyle.text}>{task.priority} Priority</span>
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p
                            className={`font-mono text-xs tabular-nums ${
                              overdue
                                ? 'font-semibold text-rose-600 dark:text-rose-400'
                                : 'text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {formatDueDate(task.due_date)}
                          </p>
                          {overdue && (
                            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                              Overdue
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
