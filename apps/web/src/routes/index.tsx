import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../features/auth/useAuth.js';
import { AuthScreen } from './public/AuthScreen.js';
import { OnboardingWizard } from './onboarding/OnboardingWizard.js';
import { Dashboard } from './app/Dashboard.js';
import { TrustDashboard } from './app/TrustDashboard.js';
import { AdminDashboard } from './admin/AdminDashboard.js';
import { VerificationQueue } from './admin/VerificationQueue.js';
import { WalletScreen } from './app/WalletScreen.js';
import { SessionsView } from './app/SessionsView.js';
import { LiveSessionRoom } from './app/LiveSessionRoom.js';
import { DoubtCenter } from './app/DoubtCenter.js';
import { FindTeachers } from './app/FindTeachers.js';
import { ProfileSettings } from './app/ProfileSettings.js';
import { Role } from '@skillswap/shared-types';

function ProtectedRoute({ children, requireRole }: { children: JSX.Element; requireRole?: Role }) {
  const { isAuthenticated, user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-paper text-slate text-xs">
        Loading session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireRole && user?.role !== requireRole) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route element={<AuthScreen />}>
        <Route path="/login" element={null} />
        <Route path="/register" element={null} />
      </Route>

      {/* Onboarding */}
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <OnboardingWizard />
          </ProtectedRoute>
        }
      />

      {/* Protected App routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/sessions"
        element={
          <ProtectedRoute>
            <SessionsView />
          </ProtectedRoute>
        }
      />
      <Route
        path="/sessions/:id/room"
        element={
          <ProtectedRoute>
            <LiveSessionRoom />
          </ProtectedRoute>
        }
      />
      <Route
        path="/wallet"
        element={
          <ProtectedRoute>
            <WalletScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/trust"
        element={
          <ProtectedRoute>
            <TrustDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/doubts"
        element={
          <ProtectedRoute>
            <DoubtCenter />
          </ProtectedRoute>
        }
      />

      <Route
        path="/match"
        element={
          <ProtectedRoute>
            <FindTeachers />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <ProfileSettings />
          </ProtectedRoute>
        }
      />

      {/* Admin routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute requireRole={Role.ADMIN}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/verifications"
        element={
          <ProtectedRoute requireRole={Role.ADMIN}>
            <VerificationQueue />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/disputes"
        element={
          <ProtectedRoute requireRole={Role.ADMIN}>
            <AdminDashboard initialTab="disputes" />
          </ProtectedRoute>
        }
      />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

