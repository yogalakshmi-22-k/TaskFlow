import { Pencil, Trash2 } from 'lucide-react';
import { formatDueDate, isTaskOverdue, TASK_STATUSES } from '../database/config';
import { PRIORITY_STYLES, STATUS_STYLES } from '../styles/theme';
import type { Task, TaskStatus } from '../types/task';

interface TaskTableProps {
  tasks: Task[];
  onView: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onToggleStatus: (task: Task, nextStatus: TaskStatus) => void;
}

export function TaskTable({
  tasks,
  onView,
  onEdit,
  onDelete,
  onToggleStatus,
}: TaskTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
              <th className="px-4 py-3">Task</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Due Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {tasks.map((task) => {
              const overdue = isTaskOverdue(task);
              const priorityStyle = PRIORITY_STYLES[task.priority];
              const statusStyle = STATUS_STYLES[task.status];

              return (
                <tr
                  key={task.id}
                  className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="max-w-xs px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onView(task)}
                      className="block w-full truncate text-left font-medium text-slate-900 hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-slate-100 dark:hover:text-indigo-400"
                    >
                      <span
                        className={
                          task.status === 'Completed'
                            ? 'text-slate-400 line-through dark:text-slate-500'
                            : ''
                        }
                      >
                        {task.title}
                      </span>
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-400">
                    {task.category}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className={`text-xs ${priorityStyle.text}`}>{task.priority}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <select
                      aria-label={`Change status for ${task.title}`}
                      value={task.status}
                      onChange={(e) => onToggleStatus(task, e.target.value as TaskStatus)}
                      className={`rounded-md border border-slate-200 bg-transparent px-2 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-slate-700 ${statusStyle.text}`}
                    >
                      {TASK_STATUSES.map((statusOption) => (
                        <option
                          key={statusOption}
                          value={statusOption}
                          className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                        >
                          {statusOption}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular-nums">
                    <span
                      className={
                        overdue
                          ? 'font-semibold text-rose-600 dark:text-rose-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {formatDueDate(task.due_date)}
                      {overdue ? ' · Overdue' : ''}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(task)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        aria-label={`Edit ${task.title}`}
                        title="Edit task"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(task)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                        aria-label={`Delete ${task.title}`}
                        title="Delete task"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
