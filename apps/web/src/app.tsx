import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth.js';
import { ThemeProvider } from './lib/theme.js';
import { AppShell } from './components/app-shell.js';
import { LoginPage } from './pages/login-page.js';
import { ProjectsPage } from './pages/projects-page.js';
import { ProjectDetailPage } from './pages/project-detail-page.js';
import { ProjectMembersEditPage } from './pages/project-members-edit-page.js';
import { ProjectPlanEditPage } from './pages/project-plan-edit-page.js';
import { ProjectTasksEditPage } from './pages/project-tasks-edit-page.js';
import { AdminUsersPage } from './pages/admin-users-page.js';

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-8 text-foreground">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/*"
            element={
              <Protected>
                <AppShell>
                  <Routes>
                    <Route path="/" element={<ProjectsPage />} />
                    <Route
                      path="/projects/:projectId"
                      element={<ProjectDetailPage />}
                    />
                    <Route
                      path="/projects/:projectId/members/edit"
                      element={<ProjectMembersEditPage />}
                    />
                    <Route
                      path="/projects/:projectId/edit"
                      element={<ProjectPlanEditPage />}
                    />
                    <Route
                      path="/projects/:projectId/tasks/edit"
                      element={<ProjectTasksEditPage />}
                    />
                    <Route path="/admin/users" element={<AdminUsersPage />} />
                  </Routes>
                </AppShell>
              </Protected>
            }
          />
        </Routes>
      </AuthProvider>
    </ThemeProvider>
  );
}
