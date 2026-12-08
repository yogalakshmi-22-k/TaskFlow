import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from './config.ts';
import type { Task, TaskInput, TaskPriority, TaskStatus } from '../src/types/task.ts';

export interface LocalUserRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface PasswordResetRecord {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: string;
  used: number;
}

let sqliteInstance: DatabaseSync | null = null;

export function getSqliteDb(): DatabaseSync {
  if (!sqliteInstance) {
    const dataDir = path.resolve(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const dbPath = path.join(dataDir, 'taskflow.db');
    const db = new DatabaseSync(dbPath);
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA foreign_keys = ON;');

    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        due_date TEXT NULL,
        priority TEXT NOT NULL DEFAULT 'Medium',
        status TEXT NOT NULL DEFAULT 'To Do',
        category TEXT NOT NULL DEFAULT 'General',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_local_tasks_user_id ON tasks (user_id);

      CREATE TABLE IF NOT EXISTS password_resets (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        token_hash TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        used INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);

    sqliteInstance = db;
  }
  return sqliteInstance;
}

export function createSupabaseAnonClient(): SupabaseClient {
  const { url, anonKey } = getSupabaseConfig();
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function createSupabaseUserClient(accessToken: string): SupabaseClient {
  const { url, anonKey } = getSupabaseConfig();
  return createClient(url, anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function listTasksForUser(userId: string, accessToken?: string): Promise<Task[]> {
  const supa = getSupabaseConfig();
  if (supa.enabled && accessToken) {
    const client = createSupabaseUserClient(accessToken);
    const { data, error } = await client
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) {
      throw new Error('Failed to load tasks from database', { cause: error });
    }
    return (data ?? []) as Task[];
  }

  try {
    const db = getSqliteDb();
    const stmt = db.prepare(`
      SELECT id, user_id, title, description, due_date, priority, status, category, created_at, updated_at
      FROM tasks
      WHERE user_id = ?
      ORDER BY created_at DESC
    `);
    return stmt.all(userId) as unknown as Task[];
  } catch (error) {
    throw new Error('Failed to load tasks from database', { cause: error });
  }
}

export async function getTaskByIdForUser(
  taskId: string,
  userId: string,
  accessToken?: string
): Promise<Task | null> {
  const supa = getSupabaseConfig();
  if (supa.enabled && accessToken) {
    const client = createSupabaseUserClient(accessToken);
    const { data, error } = await client
      .from('tasks')
      .select('*')
      .eq('id', taskId)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) {
      throw new Error('Failed to fetch task', { cause: error });
    }
    return (data as Task | null) ?? null;
  }

  try {
    const db = getSqliteDb();
    const stmt = db.prepare(`
      SELECT id, user_id, title, description, due_date, priority, status, category, created_at, updated_at
      FROM tasks
      WHERE id = ? AND user_id = ?
    `);
    const row = stmt.get(taskId, userId) as unknown as Task | undefined;
    return row ?? null;
  } catch (error) {
    throw new Error('Failed to fetch task', { cause: error });
  }
}

export async function createTaskForUser(
  userId: string,
  input: TaskInput,
  accessToken?: string
): Promise<Task> {
  const now = new Date().toISOString();
  const supa = getSupabaseConfig();
  if (supa.enabled && accessToken) {
    const client = createSupabaseUserClient(accessToken);
    const { data, error } = await client
      .from('tasks')
      .insert({
        user_id: userId,
        title: input.title,
        description: input.description ?? '',
        due_date: input.due_date || null,
        priority: input.priority,
        status: input.status,
        category: input.category,
      })
      .select()
      .single();
    if (error || !data) {
      throw new Error('Failed to create task', { cause: error });
    }
    return data as Task;
  }

  try {
    const db = getSqliteDb();
    const id = crypto.randomUUID();
    const stmt = db.prepare(`
      INSERT INTO tasks (id, user_id, title, description, due_date, priority, status, category, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      id,
      userId,
      input.title,
      input.description ?? '',
      input.due_date || null,
      input.priority,
      input.status,
      input.category,
      now,
      now
    );
    const created = await getTaskByIdForUser(id, userId);
    if (!created) {
      throw new Error('Task creation could not be verified');
    }
    return created;
  } catch (error) {
    throw new Error('Failed to create task', { cause: error });
  }
}

export interface TaskUpdatePatch {
  title?: string;
  description?: string;
  due_date?: string | null;
  priority?: TaskPriority;
  status?: TaskStatus;
  category?: string;
}

export async function updateTaskForUser(
  taskId: string,
  userId: string,
  patch: TaskUpdatePatch,
  accessToken?: string
): Promise<Task | null> {
  const supa = getSupabaseConfig();
  if (supa.enabled && accessToken) {
    const client = createSupabaseUserClient(accessToken);
    const { data, error } = await client
      .from('tasks')
      .update({
        ...patch,
        updated_at: new Date().toISOString(),
      })
      .eq('id', taskId)
      .eq('user_id', userId)
      .select()
      .maybeSingle();
    if (error) {
      throw new Error('Failed to update task', { cause: error });
    }
    return (data as Task | null) ?? null;
  }

  try {
    const existing = await getTaskByIdForUser(taskId, userId);
    if (!existing) {
      return null;
    }

    const updatedTitle = patch.title !== undefined ? patch.title : existing.title;
    const updatedDescription =
      patch.description !== undefined ? patch.description : existing.description;
    const updatedDueDate = patch.due_date !== undefined ? patch.due_date : existing.due_date;
    const updatedPriority = patch.priority !== undefined ? patch.priority : existing.priority;
    const updatedStatus = patch.status !== undefined ? patch.status : existing.status;
    const updatedCategory = patch.category !== undefined ? patch.category : existing.category;
    const updatedAt = new Date().toISOString();

    const db = getSqliteDb();
    const stmt = db.prepare(`
      UPDATE tasks
      SET title = ?, description = ?, due_date = ?, priority = ?, status = ?, category = ?, updated_at = ?
      WHERE id = ? AND user_id = ?
    `);
    stmt.run(
      updatedTitle,
      updatedDescription,
      updatedDueDate || null,
      updatedPriority,
      updatedStatus,
      updatedCategory,
      updatedAt,
      taskId,
      userId
    );
    return await getTaskByIdForUser(taskId, userId);
  } catch (error) {
    throw new Error('Failed to update task', { cause: error });
  }
}

export async function deleteTaskForUser(
  taskId: string,
  userId: string,
  accessToken?: string
): Promise<boolean> {
  const supa = getSupabaseConfig();
  if (supa.enabled && accessToken) {
    const client = createSupabaseUserClient(accessToken);
    const { data, error } = await client
      .from('tasks')
      .delete()
      .eq('id', taskId)
      .eq('user_id', userId)
      .select('id');
    if (error) {
      throw new Error('Failed to delete task', { cause: error });
    }
    return Array.isArray(data) && data.length > 0;
  }

  try {
    const db = getSqliteDb();
    const stmt = db.prepare(`DELETE FROM tasks WHERE id = ? AND user_id = ?`);
    const result = stmt.run(taskId, userId);
    return Number(result.changes) > 0;
  } catch (error) {
    throw new Error('Failed to delete task', { cause: error });
  }
}
