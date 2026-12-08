import { apiFetch } from './apiClient';
import type { Task, TaskInput } from '../types/task';

export const taskService = {
  async list(): Promise<Task[]> {
    const res = await apiFetch<{ tasks: Task[] }>('/api/tasks');
    return res.tasks;
  },

  async getById(id: string): Promise<Task> {
    const res = await apiFetch<{ task: Task }>(`/api/tasks/${encodeURIComponent(id)}`);
    return res.task;
  },

  async create(input: TaskInput): Promise<Task> {
    const res = await apiFetch<{ task: Task }>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.task;
  },

  async update(id: string, patch: Partial<TaskInput>): Promise<Task> {
    const res = await apiFetch<{ task: Task }>(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    return res.task;
  },

  async remove(id: string): Promise<void> {
    await apiFetch<{ success: boolean }>(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
