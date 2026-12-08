import { useState } from 'react';
import type { DashboardStats, Task } from '../types/task';

interface ProgressChartProps {
  stats: DashboardStats;
  tasks: Task[];
}

export function ProgressChart({ stats, tasks }: ProgressChartProps) {
  const [hoveredSegment, setHoveredSegment] = useState<'Completed' | 'In Progress' | 'To Do' | null>(null);

  const total = stats.total;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const completedPct = total > 0 ? stats.completed / total : 0;
  const inProgressPct = total > 0 ? stats.inProgress / total : 0;
  const todoPct = total > 0 ? stats.todo / total : 0;

  const completedLen = completedPct * circumference;
  const inProgressLen = inProgressPct * circumference;
  const todoLen = todoPct * circumference;

  const highCount = tasks.filter((t) => t.priority === 'High' && t.status !== 'Completed').length;
  const mediumCount = tasks.filter((t) => t.priority === 'Medium' && t.status !== 'Completed').length;
  const lowCount = tasks.filter((t) => t.priority === 'Low' && t.status !== 'Completed').length;
  const maxPriority = Math.max(highCount, mediumCount, lowCount, 1);

  const activeMetric = hoveredSegment
    ? hoveredSegment === 'Completed'
      ? { label: 'Completed', value: stats.completed }
      : hoveredSegment === 'In Progress'
        ? { label: 'In Progress', value: stats.inProgress }
        : { label: 'To Do', value: stats.todo }
    : { label: 'Completion', value: `${stats.completionRate}%` };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Progress Overview
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Task completion rate and active priority distribution
          </p>
        </div>
        <span className="font-mono text-xs font-medium tabular-nums text-indigo-600 dark:text-indigo-400">
          {stats.completed} / {stats.total} completed
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 items-center gap-8 md:grid-cols-2">
        {/* Radial Progress Ring */}
        <div className="flex flex-col items-center justify-center sm:flex-row sm:justify-start sm:gap-6">
          <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
            <svg className="h-40 w-40 -rotate-90" viewBox="0 0 140 140" role="img" aria-label="Task completion chart">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                strokeWidth="12"
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              {total > 0 && (
                <>
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    strokeWidth={hoveredSegment === 'To Do' ? 14 : 12}
                    strokeDasharray={`${todoLen} ${circumference}`}
                    strokeDashoffset={-(completedLen + inProgressLen)}
                    strokeLinecap="butt"
                    className="cursor-pointer stroke-slate-300 transition-all duration-200 dark:stroke-slate-600"
                    onMouseEnter={() => setHoveredSegment('To Do')}
                    onMouseLeave={() => setHoveredSegment(null)}
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    strokeWidth={hoveredSegment === 'In Progress' ? 14 : 12}
                    strokeDasharray={`${inProgressLen} ${circumference}`}
                    strokeDashoffset={-completedLen}
                    strokeLinecap="butt"
                    className="cursor-pointer stroke-blue-600 transition-all duration-200 dark:stroke-blue-500"
                    onMouseEnter={() => setHoveredSegment('In Progress')}
                    onMouseLeave={() => setHoveredSegment(null)}
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    strokeWidth={hoveredSegment === 'Completed' ? 14 : 12}
                    strokeDasharray={`${completedLen} ${circumference}`}
                    strokeDashoffset={0}
                    strokeLinecap="butt"
                    className="cursor-pointer stroke-indigo-600 transition-all duration-200 dark:stroke-indigo-500"
                    onMouseEnter={() => setHoveredSegment('Completed')}
                    onMouseLeave={() => setHoveredSegment(null)}
                  />
                </>
              )}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {activeMetric.value}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {activeMetric.label}
              </span>
            </div>
          </div>

          <div className="mt-4 w-full space-y-3 sm:mt-0">
            <button
              type="button"
              onMouseEnter={() => setHoveredSegment('Completed')}
              onMouseLeave={() => setHoveredSegment(null)}
              className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
            >
              <span className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600 dark:bg-indigo-500" />
                <span>Completed</span>
              </span>
              <span className="font-mono text-xs font-medium tabular-nums text-slate-900 dark:text-slate-100">
                {stats.completed}
              </span>
            </button>

            <button
              type="button"
              onMouseEnter={() => setHoveredSegment('In Progress')}
              onMouseLeave={() => setHoveredSegment(null)}
              className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
            >
              <span className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                <span className="h-2.5 w-2.5 rounded-sm bg-blue-600 dark:bg-blue-500" />
                <span>In Progress</span>
              </span>
              <span className="font-mono text-xs font-medium tabular-nums text-slate-900 dark:text-slate-100">
                {stats.inProgress}
              </span>
            </button>

            <button
              type="button"
              onMouseEnter={() => setHoveredSegment('To Do')}
              onMouseLeave={() => setHoveredSegment(null)}
              className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
            >
              <span className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-300 dark:bg-slate-600" />
                <span>To Do</span>
              </span>
              <span className="font-mono text-xs font-medium tabular-nums text-slate-900 dark:text-slate-100">
                {stats.todo}
              </span>
            </button>
          </div>
        </div>

        {/* Open Tasks by Priority Bars */}
        <div className="space-y-4 border-t border-slate-100 pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-8 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Open tasks by priority
          </p>

          <div className="space-y-3.5">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">High priority</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {highCount}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-rose-600 transition-all duration-300 dark:bg-rose-500"
                  style={{ width: `${Math.round((highCount / maxPriority) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">Medium priority</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {mediumCount}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all duration-300 dark:bg-blue-500"
                  style={{ width: `${Math.round((mediumCount / maxPriority) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">Low priority</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {lowCount}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all duration-300 dark:bg-indigo-400"
                  style={{ width: `${Math.round((lowCount / maxPriority) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
