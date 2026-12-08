export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskStatus = 'To Do' | 'In Progress' | 'Completed';

export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string;
  due_date: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  category: string;
  created_at: string;
  updated_at: string;
}

export interface TaskInput {
  title: string;
  description?: string;
  due_date?: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  category: string;
}

export type NavSection =
  | 'dashboard'
  | 'all'
  | 'my-tasks'
  | 'completed'
  | 'pending'
  | 'overdue'
  | 'settings';

export type TaskSortOption =
  | 'due_asc'
  | 'due_desc'
  | 'priority_desc'
  | 'created_desc';

export type TaskViewMode = 'cards' | 'table';

export interface DashboardStats {
  total: number;
  completed: number;
  pending: number;
  todo: number;
  inProgress: number;
  overdue: number;
  completionRate: number;
}
