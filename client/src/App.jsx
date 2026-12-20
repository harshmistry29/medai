import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import useStore, { getHomeRouteForRole } from './store/useStore';
import { setUnauthorizedHandler } from './utils/api';
import { routePreloaders } from './utils/routes';
import ErrorBoundary from './components/ErrorBoundary';
import Home from './pages/Home';

const Login = lazy(routePreloaders['/login']);
const Register = lazy(routePreloaders['/register']);
const OAuthCallback = lazy(routePreloaders['/oauth/callback']);
const AISymptomCheck = lazy(routePreloaders['/ai-check']);
const DoctorSearch = lazy(routePreloaders['/doctors']);
const Dashboard = lazy(routePreloaders['/dashboard']);
const Wellness = lazy(routePreloaders['/wellness']);
const GymRoutine = lazy(routePreloaders['/gym']);
const DoctorDashboard = lazy(routePreloaders['/doctor-dashboard']);
const DoctorPatients = lazy(routePreloaders['/doctor-patients']);
const AdminDashboard = lazy(routePreloaders['/admin']);
const MediBot = lazy(() => import('./components/MediBot'));

const RouteLoader = () => (
  <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center">
    <div className="w-10 h-10 border-4 border-[var(--accent)]/20 border-t-[var(--accent)] rounded-full animate-spin" />
  </div>
);

const RoleRoute = ({ allowedRoles, children }) => {
  const { user, authChecked } = useStore();

  if (!authChecked) {
    return <RouteLoader />;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }
  return children;
};

const GuestRoute = ({ children }) => {
  const { user, authChecked } = useStore();
  if (!authChecked) {
    return <RouteLoader />;
  }
  if (user) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }
  return children;
};

const AuthBridge = () => {
  const navigate = useNavigate();
  const forceExpireSession = useStore((s) => s.forceExpireSession);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      forceExpireSession();
      if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
        navigate('/login?expired=true', { replace: true });
      }
    });
    return () => setUnauthorizedHandler(null);
  }, [navigate, forceExpireSession]);

  return null;
};

const App = () => {
  const { user, checkAuth } = useStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <ErrorBoundary>
      <Router>
        <AuthBridge />
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
            <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
            <Route path="/oauth/callback" element={<OAuthCallback />} />

            {/* Patient Routes */}
            <Route path="/ai-check" element={<RoleRoute allowedRoles={['patient']}><AISymptomCheck /></RoleRoute>} />
            <Route path="/doctors" element={<RoleRoute allowedRoles={['patient']}><DoctorSearch /></RoleRoute>} />
            <Route path="/dashboard" element={<RoleRoute allowedRoles={['patient']}><Dashboard /></RoleRoute>} />
            <Route path="/wellness" element={<RoleRoute allowedRoles={['patient']}><Wellness /></RoleRoute>} />
            <Route path="/gym" element={<RoleRoute allowedRoles={['patient']}><GymRoutine /></RoleRoute>} />

            {/* Doctor Routes */}
            <Route path="/doctor-dashboard" element={<RoleRoute allowedRoles={['doctor']}><DoctorDashboard /></RoleRoute>} />
            <Route path="/doctor-patients" element={<RoleRoute allowedRoles={['doctor']}><DoctorPatients /></RoleRoute>} />

            {/* Admin Routes */}
            <Route path="/admin" element={<RoleRoute allowedRoles={['admin']}><AdminDashboard /></RoleRoute>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          {user && <MediBot />}
        </Suspense>
      </Router>
    </ErrorBoundary>
  );
};

export default App;
