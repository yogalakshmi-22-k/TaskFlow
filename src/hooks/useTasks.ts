import { useCallback, useEffect, useMemo, useState } from 'react';
import { computeDashboardStats } from '../database/config';
import { taskService } from '../services/taskService';
import type { DashboardStats, Task, TaskInput } from '../types/task';

export function useTasks(isAuthenticated: boolean) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = useCallback(async () => {
    if (!isAuthenticated) {
      setTasks([]);
      setError(null);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const list = await taskService.list();
      setTasks(list);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load tasks.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const createTask = useCallback(async (input: TaskInput): Promise<Task> => {
    const created = await taskService.create(input);
    setTasks((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateTask = useCallback(
    async (id: string, patch: Partial<TaskInput>): Promise<Task> => {
      const updated = await taskService.update(id, patch);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      return updated;
    },
    []
  );

  const deleteTask = useCallback(async (id: string): Promise<void> => {
    await taskService.remove(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const stats: DashboardStats = useMemo(() => computeDashboardStats(tasks), [tasks]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const task of tasks) {
      if (task.category) set.add(task.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [tasks]);

  return {
    tasks,
    stats,
    categories,
    isLoading,
    error,
    refreshTasks: fetchTasks,
    createTask,
    updateTask,
    deleteTask,
  };
}
