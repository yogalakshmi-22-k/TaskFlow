import { Calendar, Pencil, Trash2, X } from 'lucide-react';
import {
  formatDueDate,
  formatTimestamp,
  isTaskOverdue,
  TASK_STATUSES,
} from '../database/config';
import { PRIORITY_STYLES, STATUS_STYLES } from '../styles/theme';
import type { Task, TaskStatus } from '../types/task';

interface TaskDetailModalProps {
  task: Task | null;
  onClose: () => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, nextStatus: TaskStatus) => void;
}

export function TaskDetailModal({
  task,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
}: TaskDetailModalProps) {
  if (!task) return null;

  const overdue = isTaskOverdue(task);
  const priorityStyle = PRIORITY_STYLES[task.priority];
  const statusStyle = STATUS_STYLES[task.status];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-detail-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{task.category}</span>
              <span aria-hidden="true">·</span>
              <span className={priorityStyle.text}>{task.priority} Priority</span>
              <span aria-hidden="true">·</span>
              <span className={statusStyle.text}>{task.status}</span>
            </div>
            <h2
              id="task-detail-title"
              className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-slate-100"
            >
              {task.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close task details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Description
            </h3>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {task.description ? task.description : 'No description provided for this task.'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 border-y border-slate-100 py-4 sm:grid-cols-3 dark:border-slate-800">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Due Date</p>
              <p
                className={`mt-1 flex items-center gap-1.5 font-mono text-sm tabular-nums ${
                  overdue
                    ? 'font-semibold text-rose-600 dark:text-rose-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>{formatDueDate(task.due_date)}</span>
              </p>
              {overdue && (
                <p className="mt-0.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  Past due
                </p>
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Created</p>
              <p className="mt-1 font-mono text-sm tabular-nums text-slate-700 dark:text-slate-300">
                {formatTimestamp(task.created_at)}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Updated</p>
              <p className="mt-1 font-mono text-sm tabular-nums text-slate-700 dark:text-slate-300">
                {formatTimestamp(task.updated_at)}
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Update Status
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {TASK_STATUSES.map((statusOption) => {
                const active = task.status === statusOption;
                return (
                  <button
                    key={statusOption}
                    type="button"
                    onClick={() => onStatusChange(task, statusOption)}
                    className={`min-h-9 rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {statusOption}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              onClose();
              onDelete(task);
            }}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium whitespace-nowrap text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(task);
              }}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-indigo-700"
            >
              <Pencil className="h-4 w-4" />
              <span>Edit Task</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
