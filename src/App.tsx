import { useState } from 'react';
import { AuthGuard } from './components/AuthGuard';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Sidebar } from './components/Sidebar';
import { TaskDetailModal } from './components/TaskDetailModal';
import { TaskModal } from './components/TaskModal';
import { ToastContainer } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { useTasks } from './hooks/useTasks';
import { useTheme } from './hooks/useTheme';
import { ToastProvider, useToast } from './hooks/useToast';
import { DashboardPage } from './pages/DashboardPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { SettingsPage } from './pages/SettingsPage';
import { TasksPage } from './pages/TasksPage';
import type { NavSection, Task, TaskInput, TaskStatus, TaskViewMode } from './types/task';

type AuthView = 'login' | 'register' | 'forgot';

const VIEW_MODE_STORAGE_KEY = 'taskflow_default_view';

function getInitialViewMode(): TaskViewMode {
  if (typeof window === 'undefined') return 'cards';
  const stored = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
  return stored === 'table' ? 'table' : 'cards';
}

function TaskFlowShell() {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [authView, setAuthView] = useState<AuthView>('login');
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [defaultViewMode, setDefaultViewMode] = useState<TaskViewMode>(getInitialViewMode);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [viewingTask, setViewingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    tasks,
    stats,
    categories,
    isLoading,
    error,
    refreshTasks,
    createTask,
    updateTask,
    deleteTask,
  } = useTasks(isAuthenticated);

  const handleChangeDefaultViewMode = (mode: TaskViewMode) => {
    setDefaultViewMode(mode);
    window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    showToast(`Default layout set to ${mode}`, 'info');
  };

  const handleOpenCreateModal = () => {
    setEditingTask(null);
    setIsTaskModalOpen(true);
  };

  const handleOpenEditModal = (task: Task) => {
    setEditingTask(task);
    setIsTaskModalOpen(true);
  };

  const handleSaveTask = async (input: TaskInput, existingId?: string) => {
    if (existingId) {
      const updated = await updateTask(existingId, input);
      if (viewingTask?.id === existingId) {
        setViewingTask(updated);
      }
      showToast('Task updated', 'success');
    } else {
      await createTask(input);
      showToast('Task created', 'success');
    }
  };

  const handleToggleStatus = async (task: Task, nextStatus: TaskStatus) => {
    if (task.status === nextStatus) return;
    try {
      const updated = await updateTask(task.id, { status: nextStatus });
      if (viewingTask?.id === task.id) {
        setViewingTask(updated);
      }
      showToast(`Status updated to ${nextStatus}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update task status.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    setIsDeleting(true);
    try {
      await deleteTask(deletingTask.id);
      if (viewingTask?.id === deletingTask.id) {
        setViewingTask(null);
      }
      showToast('Task deleted', 'success');
      setDeletingTask(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete task.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setActiveSection('dashboard');
    setAuthView('login');
    showToast('Signed out', 'info');
  };

  const unauthenticatedView =
    authView === 'register' ? (
      <RegisterPage
        theme={theme}
        onToggleTheme={toggleTheme}
        onGoLogin={() => setAuthView('login')}
      />
    ) : authView === 'forgot' ? (
      <ForgotPasswordPage
        theme={theme}
        onToggleTheme={toggleTheme}
        onGoLogin={() => setAuthView('login')}
      />
    ) : (
      <LoginPage
        theme={theme}
        onToggleTheme={toggleTheme}
        onGoRegister={() => setAuthView('register')}
        onGoForgot={() => setAuthView('forgot')}
      />
    );

  return (
    <AuthGuard fallback={unauthenticatedView}>
      {user && (
        <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
          <Sidebar
            activeSection={activeSection}
            onSelectSection={setActiveSection}
            stats={stats}
            user={user}
            onLogout={handleLogout}
            isOpenMobile={isMobileSidebarOpen}
            onCloseMobile={() => setIsMobileSidebarOpen(false)}
          />

          <div className="flex min-w-0 flex-1 flex-col">
            <TopBar
              section={activeSection}
              theme={theme}
              onToggleTheme={toggleTheme}
              onNewTask={handleOpenCreateModal}
              onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
            />

            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
              {activeSection === 'dashboard' ? (
                <DashboardPage
                  user={user}
                  tasks={tasks}
                  stats={stats}
                  isLoading={isLoading}
                  error={error}
                  onRetry={refreshTasks}
                  onNavigate={setActiveSection}
                  onNewTask={handleOpenCreateModal}
                  onViewTask={setViewingTask}
                  onToggleStatus={handleToggleStatus}
                />
              ) : activeSection === 'settings' ? (
                <SettingsPage
                  theme={theme}
                  onToggleTheme={toggleTheme}
                  defaultViewMode={defaultViewMode}
                  onChangeDefaultViewMode={handleChangeDefaultViewMode}
                />
              ) : (
                <TasksPage
                  key={activeSection}
                  section={activeSection}
                  tasks={tasks}
                  categories={categories}
                  isLoading={isLoading}
                  defaultViewMode={defaultViewMode}
                  onNewTask={handleOpenCreateModal}
                  onViewTask={setViewingTask}
                  onEditTask={handleOpenEditModal}
                  onDeleteTask={setDeletingTask}
                  onToggleStatus={handleToggleStatus}
                />
              )}
            </main>
          </div>

          <TaskModal
            isOpen={isTaskModalOpen}
            editingTask={editingTask}
            onClose={() => {
              setIsTaskModalOpen(false);
              setEditingTask(null);
            }}
            onSubmit={handleSaveTask}
          />

          <TaskDetailModal
            task={viewingTask}
            onClose={() => setViewingTask(null)}
            onEdit={handleOpenEditModal}
            onDelete={setDeletingTask}
            onStatusChange={handleToggleStatus}
          />

          <ConfirmDialog
            isOpen={Boolean(deletingTask)}
            title="Delete task"
            message={
              deletingTask
                ? `Are you sure you want to permanently delete "${deletingTask.title}"? This action cannot be undone.`
                : ''
            }
            confirmLabel="Delete Task"
            isSubmitting={isDeleting}
            onConfirm={handleConfirmDelete}
            onCancel={() => setDeletingTask(null)}
          />
        </div>
      )}
    </AuthGuard>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <TaskFlowShell />
        <ToastContainer />
      </AuthProvider>
    </ToastProvider>
  );
}
