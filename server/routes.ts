import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import {
  hashPassword,
  hashResetToken,
  requireAuth,
  signSessionToken,
  verifyPassword,
  type AuthRequest,
} from './auth.ts';
import { getSupabaseConfig } from './config.ts';
import {
  createSupabaseAnonClient,
  createSupabaseUserClient,
  createTaskForUser,
  deleteTaskForUser,
  getSqliteDb,
  getTaskByIdForUser,
  listTasksForUser,
  updateTaskForUser,
  type LocalUserRecord,
  type PasswordResetRecord,
} from './db.ts';
import type { TaskPriority, TaskStatus, User } from '../src/types/task.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const VALID_PRIORITIES: ReadonlySet<string> = new Set(['High', 'Medium', 'Low']);
const VALID_STATUSES: ReadonlySet<string> = new Set(['To Do', 'In Progress', 'Completed']);

function normalizeEmail(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

function validateTaskPayload(
  body: Record<string, unknown>,
  isPartial: boolean
): { error?: string; data?: Record<string, unknown> } {
  const data: Record<string, unknown> = {};

  if (!isPartial || body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title) {
      return { error: 'Task title is required.' };
    }
    if (title.length > 160) {
      return { error: 'Task title must be 160 characters or fewer.' };
    }
    data.title = title;
  }

  if (!isPartial || body.description !== undefined) {
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (description.length > 2000) {
      return { error: 'Task description must be 2000 characters or fewer.' };
    }
    data.description = description;
  }

  if (!isPartial || body.due_date !== undefined) {
    if (body.due_date === null || body.due_date === '') {
      data.due_date = null;
    } else if (typeof body.due_date === 'string' && DATE_REGEX.test(body.due_date.trim())) {
      data.due_date = body.due_date.trim();
    } else {
      return { error: 'Due date must be a valid YYYY-MM-DD date.' };
    }
  }

  if (!isPartial || body.priority !== undefined) {
    const priority = typeof body.priority === 'string' ? body.priority.trim() : 'Medium';
    if (!VALID_PRIORITIES.has(priority)) {
      return { error: 'Priority must be High, Medium, or Low.' };
    }
    data.priority = priority as TaskPriority;
  }

  if (!isPartial || body.status !== undefined) {
    const status = typeof body.status === 'string' ? body.status.trim() : 'To Do';
    if (!VALID_STATUSES.has(status)) {
      return { error: 'Status must be To Do, In Progress, or Completed.' };
    }
    data.status = status as TaskStatus;
  }

  if (!isPartial || body.category !== undefined) {
    const category = typeof body.category === 'string' ? body.category.trim() : 'General';
    if (!category) {
      return { error: 'Category is required.' };
    }
    if (category.length > 50) {
      return { error: 'Category must be 50 characters or fewer.' };
    }
    data.category = category;
  }

  return { data };
}

export function createApiRouter(): Router {
  const router = Router();

  router.get('/health', (_req, res: Response) => {
    res.json({ status: 'ok' });
  });

  router.get('/auth/mode', (_req, res: Response) => {
    const supa = getSupabaseConfig();
    res.json({ provider: supa.enabled ? 'supabase' : 'local' });
  });

  router.post('/auth/register', async (req, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const supa = getSupabaseConfig();
    if (supa.enabled) {
      try {
        const client = createSupabaseAnonClient();
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: {
            data: { name },
          },
        });
        if (error) {
          res.status(400).json({ error: error.message });
          return;
        }
        if (!data.user) {
          res.status(400).json({ error: 'Registration could not be completed.' });
          return;
        }
        const user: User = {
          id: data.user.id,
          name,
          email: data.user.email || email,
          created_at: data.user.created_at || new Date().toISOString(),
        };
        if (!data.session?.access_token) {
          res.status(201).json({
            requiresEmailVerification: true,
            message: 'Account created. Please verify your email before signing in.',
            user,
          });
          return;
        }
        res.status(201).json({
          token: data.session.access_token,
          user,
        });
        return;
      } catch (error) {
        console.error('Supabase registration error:', error);
        res.status(500).json({ error: 'Registration failed. Please try again.' });
        return;
      }
    }

    try {
      const db = getSqliteDb();
      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const id = crypto.randomUUID();
      const createdAt = new Date().toISOString();
      const passwordHash = hashPassword(password);

      db.prepare(
        'INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)'
      ).run(id, name, email, passwordHash, createdAt);

      const user: User = { id, name, email, created_at: createdAt };
      const token = signSessionToken(user);
      res.status(201).json({ token, user });
    } catch (error) {
      console.error('Local registration error:', error);
      res.status(500).json({ error: 'Registration failed. Please try again.' });
    }
  });

  router.post('/auth/login', async (req, res: Response) => {
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!EMAIL_REGEX.test(email) || !password) {
      res.status(400).json({ error: 'Please provide a valid email and password.' });
      return;
    }

    const supa = getSupabaseConfig();
    if (supa.enabled) {
      try {
        const client = createSupabaseAnonClient();
        const { data, error } = await client.auth.signInWithPassword({ email, password });
        if (error || !data.session || !data.user) {
          res.status(401).json({ error: error?.message || 'Invalid email or password.' });
          return;
        }
        const metaName =
          typeof data.user.user_metadata?.name === 'string' && data.user.user_metadata.name.trim()
            ? data.user.user_metadata.name.trim()
            : email.split('@')[0];
        const user: User = {
          id: data.user.id,
          name: metaName,
          email: data.user.email || email,
          created_at: data.user.created_at || new Date().toISOString(),
        };
        res.json({ token: data.session.access_token, user });
        return;
      } catch (error) {
        console.error('Supabase login error:', error);
        res.status(500).json({ error: 'Login failed. Please try again.' });
        return;
      }
    }

    try {
      const db = getSqliteDb();
      const row = db
        .prepare('SELECT id, name, email, password_hash, created_at FROM users WHERE email = ?')
        .get(email) as unknown as LocalUserRecord | undefined;

      if (!row || !verifyPassword(password, row.password_hash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const user: User = {
        id: row.id,
        name: row.name,
        email: row.email,
        created_at: row.created_at,
      };
      const token = signSessionToken(user);
      res.json({ token, user });
    } catch (error) {
      console.error('Local login error:', error);
      res.status(500).json({ error: 'Login failed. Please try again.' });
    }
  });

  router.post('/auth/logout', async (req: AuthRequest, res: Response) => {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice('Bearer '.length).trim()
        : '';
    const supa = getSupabaseConfig();
    if (supa.enabled && token) {
      try {
        const client = createSupabaseUserClient(token);
        await client.auth.signOut();
      } catch (error) {
        console.error('Supabase signOut error:', error);
      }
    }
    res.json({ success: true });
  });

  router.post('/auth/forgot-password', async (req, res: Response) => {
    const email = normalizeEmail(req.body?.email);
    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const supa = getSupabaseConfig();
    if (supa.enabled) {
      try {
        const client = createSupabaseAnonClient();
        const redirectTo = process.env.APP_URL ? `${process.env.APP_URL}/reset-password` : undefined;
        await client.auth.resetPasswordForEmail(email, redirectTo ? { redirectTo } : undefined);
        res.json({
          message: 'If an account exists for that email, a password reset link has been sent.',
        });
        return;
      } catch (error) {
        console.error('Supabase forgot-password error:', error);
        res.status(500).json({ error: 'Could not process password reset request.' });
        return;
      }
    }

    try {
      const db = getSqliteDb();
      const user = db
        .prepare('SELECT id, email FROM users WHERE email = ?')
        .get(email) as unknown as { id: string; email: string } | undefined;

      if (user) {
        const rawToken = crypto.randomBytes(4).toString('hex').toUpperCase();
        const tokenHash = hashResetToken(rawToken);
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        db.prepare(
          'INSERT INTO password_resets (id, user_id, token_hash, expires_at, used) VALUES (?, ?, ?, ?, 0)'
        ).run(crypto.randomUUID(), user.id, tokenHash, expiresAt);

        console.info(
          `[TaskFlow Password Reset] Reset code for ${user.email}: ${rawToken} (expires ${expiresAt})`
        );
      }

      res.json({
        message:
          'If an account exists for that email, a reset code has been generated. Check your email or server console if running locally.',
      });
    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({ error: 'Could not process password reset request.' });
    }
  });

  router.post('/auth/reset-password', async (req, res: Response) => {
    const email = normalizeEmail(req.body?.email);
    const token = typeof req.body?.token === 'string' ? req.body.token.trim().toUpperCase() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!EMAIL_REGEX.test(email) || !token) {
      res.status(400).json({ error: 'Email and reset code are required.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }

    const supa = getSupabaseConfig();
    if (supa.enabled) {
      res.status(400).json({
        error: 'When using Supabase Authentication, complete password reset via the email link sent to your inbox.',
      });
      return;
    }

    try {
      const db = getSqliteDb();
      const user = db
        .prepare('SELECT id FROM users WHERE email = ?')
        .get(email) as unknown as { id: string } | undefined;

      if (!user) {
        res.status(400).json({ error: 'Invalid or expired reset code.' });
        return;
      }

      const tokenHash = hashResetToken(token);
      const resetRecord = db
        .prepare(
          `SELECT id, user_id, token_hash, expires_at, used
           FROM password_resets
           WHERE user_id = ? AND token_hash = ? AND used = 0
           ORDER BY expires_at DESC
           LIMIT 1`
        )
        .get(user.id, tokenHash) as unknown as PasswordResetRecord | undefined;

      if (!resetRecord || new Date(resetRecord.expires_at).getTime() < Date.now()) {
        res.status(400).json({ error: 'Invalid or expired reset code.' });
        return;
      }

      const newHash = hashPassword(newPassword);
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, user.id);
      db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(resetRecord.id);

      res.json({ message: 'Your password has been updated. You can now sign in.' });
    } catch (error) {
      console.error('Reset password error:', error);
      res.status(500).json({ error: 'Could not reset password.' });
    }
  });

  router.get('/auth/me', requireAuth, (req: AuthRequest, res: Response) => {
    res.json({ user: req.user });
  });

  router.patch('/auth/profile', requireAuth, async (req: AuthRequest, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
      return;
    }

    const supa = getSupabaseConfig();
    if (supa.enabled && req.accessToken) {
      try {
        const client = createSupabaseUserClient(req.accessToken);
        const { data, error } = await client.auth.updateUser({ data: { name } });
        if (error || !data.user) {
          res.status(400).json({ error: error?.message || 'Failed to update profile.' });
          return;
        }
        res.json({
          user: {
            id: data.user.id,
            name,
            email: data.user.email || req.user!.email,
            created_at: req.user!.created_at,
          },
        });
        return;
      } catch (error) {
        console.error('Supabase profile update error:', error);
        res.status(500).json({ error: 'Failed to update profile.' });
        return;
      }
    }

    try {
      const db = getSqliteDb();
      db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, req.user!.id);
      res.json({
        user: {
          ...req.user!,
          name,
        },
      });
    } catch (error) {
      console.error('Profile update error:', error);
      res.status(500).json({ error: 'Failed to update profile.' });
    }
  });

  router.post('/auth/change-password', requireAuth, async (req: AuthRequest, res: Response) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }

    const supa = getSupabaseConfig();
    if (supa.enabled && req.accessToken) {
      try {
        const client = createSupabaseUserClient(req.accessToken);
        const { error } = await client.auth.updateUser({ password: newPassword });
        if (error) {
          res.status(400).json({ error: error.message });
          return;
        }
        res.json({ message: 'Password updated successfully.' });
        return;
      } catch (error) {
        console.error('Supabase change password error:', error);
        res.status(500).json({ error: 'Failed to change password.' });
        return;
      }
    }

    if (!currentPassword) {
      res.status(400).json({ error: 'Current password is required.' });
      return;
    }

    try {
      const db = getSqliteDb();
      const row = db
        .prepare('SELECT password_hash FROM users WHERE id = ?')
        .get(req.user!.id) as unknown as { password_hash: string } | undefined;

      if (!row || !verifyPassword(currentPassword, row.password_hash)) {
        res.status(401).json({ error: 'Current password is incorrect.' });
        return;
      }

      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
        hashPassword(newPassword),
        req.user!.id
      );
      res.json({ message: 'Password updated successfully.' });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({ error: 'Failed to change password.' });
    }
  });

  // Task CRUD endpoints (authenticated, user-scoped)
  router.get('/tasks', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const tasks = await listTasksForUser(req.user!.id, req.accessToken);
      res.json({ tasks });
    } catch (error) {
      console.error('GET /api/tasks error:', error);
      res.status(500).json({ error: 'Failed to fetch tasks.' });
    }
  });

  router.get('/tasks/:id', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const task = await getTaskByIdForUser(String(req.params.id), req.user!.id, req.accessToken);
      if (!task) {
        res.status(404).json({ error: 'Task not found.' });
        return;
      }
      res.json({ task });
    } catch (error) {
      console.error('GET /api/tasks/:id error:', error);
      res.status(500).json({ error: 'Failed to fetch task details.' });
    }
  });

  router.post('/tasks', requireAuth, async (req: AuthRequest, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const validation = validateTaskPayload(body, false);
    if (validation.error || !validation.data) {
      res.status(400).json({ error: validation.error || 'Invalid task input.' });
      return;
    }

    try {
      const created = await createTaskForUser(
        req.user!.id,
        {
          title: validation.data.title as string,
          description: validation.data.description as string,
          due_date: (validation.data.due_date as string | null) ?? null,
          priority: validation.data.priority as TaskPriority,
          status: validation.data.status as TaskStatus,
          category: validation.data.category as string,
        },
        req.accessToken
      );
      res.status(201).json({ task: created });
    } catch (error) {
      console.error('POST /api/tasks error:', error);
      res.status(500).json({ error: 'Failed to create task.' });
    }
  });

  const handleUpdate = async (req: AuthRequest, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const isPartial = req.method === 'PATCH';
    const validation = validateTaskPayload(body, isPartial);
    if (validation.error || !validation.data) {
      res.status(400).json({ error: validation.error || 'Invalid task update.' });
      return;
    }

    try {
      const updated = await updateTaskForUser(
        String(req.params.id),
        req.user!.id,
        validation.data,
        req.accessToken
      );
      if (!updated) {
        res.status(404).json({ error: 'Task not found.' });
        return;
      }
      res.json({ task: updated });
    } catch (error) {
      console.error(`${req.method} /api/tasks/:id error:`, error);
      res.status(500).json({ error: 'Failed to update task.' });
    }
  };

  router.put('/tasks/:id', requireAuth, handleUpdate);
  router.patch('/tasks/:id', requireAuth, handleUpdate);

  router.delete('/tasks/:id', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const deleted = await deleteTaskForUser(String(req.params.id), req.user!.id, req.accessToken);
      if (!deleted) {
        res.status(404).json({ error: 'Task not found.' });
        return;
      }
      res.json({ success: true });
    } catch (error) {
      console.error('DELETE /api/tasks/:id error:', error);
      res.status(500).json({ error: 'Failed to delete task.' });
    }
  });

  return router;
}
