export const routePreloaders = {
  '/login': () => import('../pages/Login'),
  '/register': () => import('../pages/Register'),
  '/oauth/callback': () => import('../pages/OAuthCallback'),
  '/ai-check': () => import('../pages/AISymptomCheck'),
  '/doctors': () => import('../pages/DoctorSearch'),
  '/dashboard': () => import('../pages/Dashboard'),
  '/wellness': () => import('../pages/Wellness'),
  '/gym': () => import('../pages/GymRoutine'),
  '/doctor-dashboard': () => import('../pages/DoctorDashboard'),
  '/doctor-patients': () => import('../pages/DoctorPatients'),
  '/admin': () => import('../pages/AdminDashboard')
};
