import { useMemo, useState } from 'react';
import { LayoutGrid, Search, Table2, X } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { TaskCard } from '../components/TaskCard';
import { TaskTable } from '../components/TaskTable';
import {
  isTaskOverdue,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../database/config';
import type {
  NavSection,
  Task,
  TaskPriority,
  TaskSortOption,
  TaskStatus,
  TaskViewMode,
} from '../types/task';

interface TasksPageProps {
  section: Exclude<NavSection, 'dashboard' | 'settings'>;
  tasks: Task[];
  categories: string[];
  isLoading: boolean;
  defaultViewMode: TaskViewMode;
  onNewTask: () => void;
  onViewTask: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onToggleStatus: (task: Task, nextStatus: TaskStatus) => void;
}

const SECTION_DESCRIPTIONS: Record<
  Exclude<NavSection, 'dashboard' | 'settings'>,
  string
> = {
  all: 'View, search, filter, and manage every task in your workspace.',
  'my-tasks': 'Your active personal workload prioritized for immediate execution.',
  completed: 'Archive of tasks you have marked as completed.',
  pending: 'All tasks currently in To Do or In Progress states.',
  overdue: 'Active tasks whose due date has passed.',
};

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  High: 3,
  Medium: 2,
  Low: 1,
};

export function TasksPage({
  section,
  tasks,
  categories,
  isLoading,
  defaultViewMode,
  onNewTask,
  onViewTask,
  onEditTask,
  onDeleteTask,
  onToggleStatus,
}: TasksPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | TaskPriority>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<TaskSortOption>('due_asc');
  const [viewMode, setViewMode] = useState<TaskViewMode>(defaultViewMode);

  const sectionTasks = useMemo(() => {
    switch (section) {
      case 'completed':
        return tasks.filter((t) => t.status === 'Completed');
      case 'pending':
        return tasks.filter((t) => t.status !== 'Completed');
      case 'overdue':
        return tasks.filter((t) => isTaskOverdue(t));
      case 'my-tasks':
        return tasks.filter((t) => t.status !== 'Completed');
      case 'all':
      default:
        return tasks;
    }
  }, [tasks, section]);

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = sectionTasks.filter((task) => {
      if (query) {
        const hay = `${task.title} ${task.description} ${task.category}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      if (statusFilter !== 'All' && task.status !== statusFilter) {
        return false;
      }
      if (priorityFilter !== 'All' && task.priority !== priorityFilter) {
        return false;
      }
      if (categoryFilter !== 'All' && task.category !== categoryFilter) {
        return false;
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'due_asc') {
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return a.due_date.localeCompare(b.due_date);
      }
      if (sortBy === 'due_desc') {
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return b.due_date.localeCompare(a.due_date);
      }
      if (sortBy === 'priority_desc') {
        const diff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        if (diff !== 0) return diff;
        return (a.due_date || '9999-12-31').localeCompare(b.due_date || '9999-12-31');
      }
      return b.created_at.localeCompare(a.created_at);
    });
  }, [sectionTasks, searchQuery, statusFilter, priorityFilter, categoryFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    categoryFilter !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('All');
    setPriorityFilter('All');
    setCategoryFilter('All');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {SECTION_DESCRIPTIONS[section]}
        </p>

        {/* Cards vs Table Switcher */}
        <div
          role="group"
          aria-label="Task layout view"
          className="inline-flex self-start rounded-lg border border-slate-200 bg-white p-1 sm:self-auto dark:border-slate-800 dark:bg-slate-900"
        >
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              viewMode === 'cards'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Cards</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              viewMode === 'table'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            <span>Table</span>
          </button>
        </div>
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6">
          {/* Search */}
          <div className="relative xl:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks by title, description, category..."
              aria-label="Search tasks"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-950"
            />
          </div>

          {/* Status Filter */}
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | TaskStatus)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="All">Status: All</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                Status: {s}
              </option>
            ))}
          </select>

          {/* Priority Filter */}
          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'All' | TaskPriority)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="All">Priority: All</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                Priority: {p}
              </option>
            ))}
          </select>

          {/* Category Filter */}
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="All">Category: All</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                Category: {cat}
              </option>
            ))}
          </select>

          {/* Sort */}
          <select
            aria-label="Sort tasks"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as TaskSortOption)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="due_asc">Due date: Earliest</option>
            <option value="due_desc">Due date: Latest</option>
            <option value="priority_desc">Priority: High to Low</option>
            <option value="created_desc">Recently created</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono tabular-nums">
            Showing {filteredTasks.length} of {sectionTasks.length} tasks
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              <X className="h-3.5 w-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Task Listing */}
      {isLoading && tasks.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : filteredTasks.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            title="No matching tasks"
            description="Try adjusting your search query, status, priority, or category filters."
            actionLabel="Clear Filters"
            onAction={resetFilters}
          />
        ) : (
          <EmptyState
            title={
              section === 'overdue'
                ? 'No overdue tasks'
                : section === 'completed'
                  ? 'No completed tasks yet'
                  : 'No tasks in this view'
            }
            description={
              section === 'overdue'
                ? 'Great work staying ahead of your deadlines.'
                : 'Create a new task to organize your priorities and track progress.'
            }
            actionLabel={section === 'overdue' ? undefined : 'New Task'}
            onAction={section === 'overdue' ? undefined : onNewTask}
          />
        )
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onView={onViewTask}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
              onToggleStatus={onToggleStatus}
            />
          ))}
        </div>
      ) : (
        <TaskTable
          tasks={filteredTasks}
          onView={onViewTask}
          onEdit={onEditTask}
          onDelete={onDeleteTask}
          onToggleStatus={onToggleStatus}
        />
      )}
    </div>
  );
}
