import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import AISymptomCheck from './pages/AISymptomCheck';
import DoctorSearch from './pages/DoctorSearch';
import Dashboard from './pages/Dashboard';
import Wellness from './pages/Wellness';
import GymRoutine from './pages/GymRoutine';
import DoctorDashboard from './pages/DoctorDashboard';
import DoctorPatients from './pages/DoctorPatients';
import MediBot from './components/MediBot';
import useStore from './store/useStore';

const App = () => {
  const { user, checkAuth } = useStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <Router>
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
    </Router>
  );
};

export default App;
