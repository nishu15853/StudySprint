import { Suspense, lazy } from 'react';
import { Loader2 } from 'lucide-react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { GuestRoute } from '@/components/auth/GuestRoute';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { WorkspaceLayout } from '@/components/layout/WorkspaceLayout';
import { AuthProvider } from '@/context/AuthContext';
import { StudyProvider } from '@/context/StudyContext';
import { SubjectsProvider } from '@/context/SubjectContext';
import { ToastProvider } from '@/context/ToastContext';
import { LandingPage } from '@/pages/LandingPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

// Route-level code splitting for faster initial landing-page loads
const LoginPage = lazy(() =>
  import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('@/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const CalendarPage = lazy(() =>
  import('@/pages/CalendarPage').then((m) => ({ default: m.CalendarPage })),
);
const RevisionPage = lazy(() =>
  import('@/pages/RevisionPage').then((m) => ({ default: m.RevisionPage })),
);
const SubjectsPage = lazy(() =>
  import('@/pages/SubjectsPage').then((m) => ({ default: m.SubjectsPage })),
);
const SubjectDetailPage = lazy(() =>
  import('@/pages/SubjectDetailPage').then((m) => ({ default: m.SubjectDetailPage })),
);
const ImportSyllabusPage = lazy(() =>
  import('@/pages/ImportSyllabusPage').then((m) => ({ default: m.ImportSyllabusPage })),
);
const StudyRoomsPage = lazy(() =>
  import('@/pages/StudyRoomsPage').then((m) => ({ default: m.StudyRoomsPage })),
);
const RoomDetailPage = lazy(() =>
  import('@/pages/RoomDetailPage').then((m) => ({ default: m.RoomDetailPage })),
);
const TasksPage = lazy(() =>
  import('@/pages/TasksPage').then((m) => ({ default: m.TasksPage })),
);
const NotesPage = lazy(() =>
  import('@/pages/NotesPage').then((m) => ({ default: m.NotesPage })),
);
const ExamsPage = lazy(() =>
  import('@/pages/ExamsPage').then((m) => ({ default: m.ExamsPage })),
);
const FocusPage = lazy(() =>
  import('@/pages/FocusPage').then((m) => ({ default: m.FocusPage })),
);
const AnalyticsPage = lazy(() =>
  import('@/pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
);
const ResourcesPage = lazy(() =>
  import('@/pages/ResourcesPage').then((m) => ({ default: m.ResourcesPage })),
);
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const ProfilePage = lazy(() =>
  import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);

function RouteFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center gap-2 py-20 text-sm text-[var(--text-muted)]">
      <Loader2 className="h-5 w-5 animate-spin text-[#6C5CE7]" aria-hidden="true" />
      Loading module…
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <AuthProvider>
            <StudyProvider>
              <SubjectsProvider>
              <BrowserRouter>
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route
                      path="/login"
                      element={
                        <GuestRoute>
                          <LoginPage />
                        </GuestRoute>
                      }
                    />
                    <Route
                      path="/register"
                      element={
                        <GuestRoute>
                          <RegisterPage />
                        </GuestRoute>
                      }
                    />
                    <Route
                      element={
                        <ProtectedRoute allowGuest>
                          <WorkspaceLayout />
                        </ProtectedRoute>
                      }
                    >
                      <Route path="/dashboard" element={<DashboardPage />} />
                      <Route path="/calendar" element={<CalendarPage />} />
                      <Route path="/revision" element={<RevisionPage />} />
                      <Route path="/subjects" element={<SubjectsPage />} />
                      <Route path="/subjects/import" element={<ImportSyllabusPage />} />
                      <Route path="/subjects/:id" element={<SubjectDetailPage />} />
                      <Route path="/rooms" element={<StudyRoomsPage />} />
                      <Route path="/rooms/:roomId" element={<RoomDetailPage />} />
                      <Route path="/tasks" element={<TasksPage />} />
                      <Route path="/notes" element={<NotesPage />} />
                      <Route path="/exams" element={<ExamsPage />} />
                      <Route path="/focus" element={<FocusPage />} />
                      <Route path="/analytics" element={<AnalyticsPage />} />
                      <Route path="/resources" element={<ResourcesPage />} />
                      <Route path="/settings" element={<SettingsPage />} />
                      <Route
                        path="/profile"
                        element={
                          <ProtectedRoute allowGuest={false}>
                            <ProfilePage />
                          </ProtectedRoute>
                        }
                      />
                    </Route>
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
              </SubjectsProvider>
            </StudyProvider>
          </AuthProvider>
        </ToastProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default App;
