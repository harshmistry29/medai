import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import AISymptomCheck from './pages/AISymptomCheck';
import DoctorSearch from './pages/DoctorSearch';
import Dashboard from './pages/Dashboard';
import Wellness from './pages/Wellness';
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
        <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
        <Route path="/register" element={!user ? <Register /> : <Navigate to="/" />} />
        <Route path="/ai-check" element={user ? <AISymptomCheck /> : <Navigate to="/login" />} />
        <Route path="/doctors" element={user ? <DoctorSearch /> : <Navigate to="/login" />} />
        <Route path="/dashboard" element={user ? <Dashboard /> : <Navigate to="/login" />} />
        <Route path="/wellness" element={user ? <Wellness /> : <Navigate to="/login" />} />
      </Routes>
      {user && <MediBot />}
    </Router>
  );
};

export default App;
