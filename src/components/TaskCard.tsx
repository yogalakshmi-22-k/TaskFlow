import { CheckCircle2, Circle, Clock, Pencil, Trash2 } from 'lucide-react';
import { formatDueDate, isTaskOverdue } from '../database/config';
import { PRIORITY_STYLES, STATUS_STYLES } from '../styles/theme';
import type { Task, TaskStatus } from '../types/task';

interface TaskCardProps {
  task: Task;
  onView: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onToggleStatus: (task: Task, nextStatus: TaskStatus) => void;
}

export function TaskCard({
  task,
  onView,
  onEdit,
  onDelete,
  onToggleStatus,
}: TaskCardProps) {
  const overdue = isTaskOverdue(task);
  const statusStyle = STATUS_STYLES[task.status];
  const priorityStyle = PRIORITY_STYLES[task.priority];

  const handleQuickComplete = () => {
    const next: TaskStatus = task.status === 'Completed' ? 'To Do' : 'Completed';
    onToggleStatus(task, next);
  };

  return (
    <article className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700">
      <div>
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={handleQuickComplete}
            className="mt-0.5 shrink-0 text-slate-400 transition-colors hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-slate-500 dark:hover:text-indigo-400"
            aria-label={
              task.status === 'Completed' ? 'Mark task as To Do' : 'Mark task as Completed'
            }
          >
            {task.status === 'Completed' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ) : task.status === 'In Progress' ? (
              <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            ) : (
              <Circle className="h-5 w-5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onView(task)}
            className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-indigo-600"
          >
            <h3
              className={`font-display text-base font-semibold leading-snug ${
                task.status === 'Completed'
                  ? 'text-slate-400 line-through dark:text-slate-500'
                  : 'text-slate-900 group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-300'
              }`}
            >
              {task.title}
            </h3>
          </button>
        </div>

        {/* Clean unboxed metadata row */}
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 pl-8 text-xs text-slate-500 dark:text-slate-400">
          <span>{task.category}</span>
          <span aria-hidden="true">·</span>
          <span className={priorityStyle.text}>{task.priority} Priority</span>
          <span aria-hidden="true">·</span>
          <span className={statusStyle.text}>{task.status}</span>
        </div>

        {task.description && (
          <p className="mt-3 line-clamp-2 pl-8 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {task.description}
          </p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 pl-8 dark:border-slate-800">
        <span
          className={`font-mono text-xs tabular-nums ${
            overdue
              ? 'font-semibold text-rose-600 dark:text-rose-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {formatDueDate(task.due_date)}
          {overdue ? ' (Overdue)' : ''}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label={`Edit ${task.title}`}
            title="Edit task"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
            aria-label={`Delete ${task.title}`}
            title="Delete task"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
