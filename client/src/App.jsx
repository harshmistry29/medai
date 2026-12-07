import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import useStore from './store/useStore';

const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const AISymptomCheck = lazy(() => import('./pages/AISymptomCheck'));
const DoctorSearch = lazy(() => import('./pages/DoctorSearch'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Wellness = lazy(() => import('./pages/Wellness'));
const GymRoutine = lazy(() => import('./pages/GymRoutine'));
const DoctorDashboard = lazy(() => import('./pages/DoctorDashboard'));
const DoctorPatients = lazy(() => import('./pages/DoctorPatients'));
const MediBot = lazy(() => import('./components/MediBot'));

const RouteLoader = () => (
  <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center">
    <div className="w-10 h-10 border-4 border-[var(--accent)]/20 border-t-[var(--accent)] rounded-full animate-spin" />
  </div>
);

const App = () => {
  const { user, checkAuth } = useStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <Router>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={!user ? <Login /> : <Navigate to={user.role === 'doctor' ? '/doctor-dashboard' : '/dashboard'} />} />
          <Route path="/register" element={!user ? <Register /> : <Navigate to={user.role === 'doctor' ? '/doctor-dashboard' : '/dashboard'} />} />

          {/* Patient Only Routes */}
          <Route path="/ai-check" element={user?.role === 'patient' ? <AISymptomCheck /> : <Navigate to="/login" />} />
          <Route path="/doctors" element={user?.role === 'patient' ? <DoctorSearch /> : <Navigate to="/login" />} />
          <Route path="/dashboard" element={user?.role === 'patient' ? <Dashboard /> : <Navigate to="/login" />} />
          <Route path="/wellness" element={user?.role === 'patient' ? <Wellness /> : <Navigate to="/login" />} />
          <Route path="/gym" element={user?.role === 'patient' ? <GymRoutine /> : <Navigate to="/login" />} />

          {/* Doctor Only Routes */}
          <Route path="/doctor-dashboard" element={user?.role === 'doctor' ? <DoctorDashboard /> : <Navigate to="/login" />} />
          <Route path="/doctor-patients" element={user?.role === 'doctor' ? <DoctorPatients /> : <Navigate to="/login" />} />

          {/* Redirect if user tries to access unauthorized role-specific pages */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
        {user && <MediBot />}
      </Suspense>
    </Router>
  );
};

export default App;
