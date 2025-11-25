import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { CircularProgress, Box, CssBaseline } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';

// Ленивая загрузка страниц
const Login = React.lazy(() => import('./pages/Login'));
const Register = React.lazy(() => import('./pages/Register'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const Appointments = React.lazy(() => import('./pages/appointments/AppointmentsRoot'));
const LabResults = React.lazy(() => import('./pages/labresults/LabResults'));
const PatientLabResult = React.lazy(() => import('./pages/labresults/patientLabResult'));
const LabStaffResults = React.lazy(() => import('./pages/labresults/LabStaffResults'));
const LabStaffReferrals = React.lazy(() => import('./pages/labresults/LabStaffReferrals'));
const Profile = React.lazy(() => import('./pages/Profile'));
const Schedule = React.lazy(() => import('./pages/Schedule'));
const PatientAppointment = React.lazy(() => import('./pages/appointments/PatientAppointment'));
const Unauthorized = React.lazy(() => import('./pages/Unauthorized')); 
const Settings = React.lazy(() => import('./pages/Settings'));
const DoctorList = React.lazy(() => import('./components/doctors/DoctorList'));
const PatientVisit = React.lazy(() => import('./pages/doctors/PatientVisit'));
const PatientVisitList = React.lazy(() => import('./pages/doctors/PatientVisitList'));
const PatientMedicalHistory = React.lazy(() => import('./pages/doctors/PatientMedicalHistory'));
const PatientList = React.lazy(() => import('./pages/doctors/PatientList'));
const VerifyEmail = React.lazy(() => import('./pages/VerifyEmail'));
const ResetPassword = React.lazy(() => import('./pages/ResetPassword'));
const AdminProfile = React.lazy(() => import('./pages/AdminProfile'));


// Страницы регистратора
const RegistrarPatientHistory = React.lazy(() => import('./pages/appointments/RegistrarPatientHistory'));
const RegistrarQueue = React.lazy(() => import('./pages/appointments/RegistrarQueue'));
const RegistrarPatientList = React.lazy(() => import('./pages/appointments/RegistrarPatientList'));
const RegistrarReports = React.lazy(() => import('./pages/reports/RegistrarReports'));
const DoctorScheduleForReg = React.lazy(() => import('./pages/appointments/DoctorScheduleForReg'));
const RegistrarPatientMedicalHistory = React.lazy(() => import('./pages/doctors/RegistrarPatientMedicalHistory'));
const RegistrarAppointment = React.lazy(() => import('./pages/appointments/RegistrarAppointment'));
const UnregisteredPatientForm = React.lazy(() => import('./pages/appointments/UnregisteredPatientForm'));

// Провайдеры контекста
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider, useApp } from './context/AppContext';
import { AppointmentProvider } from './context/AppointmentContext';
import { LabResultsProvider } from './context/LabResultsContext';

// Компоненты
import Layout from './components/Layout';
import NotificationManager from './components/NotificationManager';

// Тема
import { lightTheme, darkTheme } from './theme';

import Doctors from './pages/AdminPages/Doctors';
import LabStaff from './pages/AdminPages/LabStaff';
import Registrar from './pages/AdminPages/Registrar';

const LoadingFallback = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
    <CircularProgress />
  </Box>
);

// Компонент защищенного маршрута
const ProtectedRoute = ({ children, requiredRoles = [] }) => {
  const { currentUser, loading, isAuthenticated, hasRole } = useAuth();
  const location = useLocation();
  const { addNotification } = useApp();

  // Показываем индикатор загрузки, пока проверяем аутентификацию
  // Пока грузим либо токен, либо самого пользователя — ничего не рендерим
  if (loading || !currentUser) {
    return <LoadingFallback />;
  }

  // Если пользователь не авторизован, перенаправляем на страницу входа с сохранением текущего пути
  if (!isAuthenticated()) {
    // Сохраняем текущий путь для перенаправления после успешного входа
    const returnUrl = encodeURIComponent(location.pathname + location.search);
    
    // Добавляем уведомление, только если мы действительно перенаправляем (не на странице логина)
    if (!location.pathname.includes('/login')) {
      addNotification?.('Для доступа к этой странице необходимо войти в систему', 'warning');
    }
    
    return <Navigate to={`/login?returnUrl=${returnUrl}`} replace />;
  }

  // Проверка роли пользователя, если указаны требуемые роли
  if (requiredRoles.length > 0) {
    // Проверка есть ли у пользователя хотя бы одна из требуемых ролей
    const hasRequiredRole = hasRole(requiredRoles);
    
    if (!hasRequiredRole) {
      // Добавляем уведомление о недостаточных правах
      addNotification?.('У вас недостаточно прав для доступа к этой странице', 'error');
      
      // Перенаправляем на страницу с ошибкой доступа и передаем информацию о требуемых ролях
      return (
        <Navigate 
          to="/unauthorized" 
          state={{ 
            requiredRoles,
            from: location.pathname,
            currentRole: currentUser?.role 
          }} 
          replace 
        />
      );
    }
  }

  // Если все проверки пройдены, отображаем защищенный контент
  return children;
};

// Резолвер маршрута для рендеринга компонента на основе роли пользователя
const RouteResolver = () => {
  const { currentUser } = useAuth();
  
  if (currentUser?.role === 'patient') {
    return <PatientLabResult />;
  } else if (currentUser?.role === 'lab_staff') {
    return <LabStaffResults />;
  }
  
  return <LabResults />;
};

// Компонент с настройкой темы
const ThemedApp = () => {
  const { darkMode } = useApp();
  const theme = darkMode ? darkTheme : lightTheme;
  
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <NotificationManager />
      <Routes>
        <Route path="/login" element={
          <React.Suspense fallback={<LoadingFallback />}>
            <Login />
          </React.Suspense>
        } />
        <Route path="/register" element={
          <React.Suspense fallback={<LoadingFallback />}>
            <Register />
          </React.Suspense>
        } />
        <Route path="/reset-password" element={
          <React.Suspense fallback={<LoadingFallback />}>
            <ResetPassword />
          </React.Suspense>
        } />
        <Route path="/verify-email/:token" element={
          <React.Suspense fallback={<LoadingFallback />}>
            <VerifyEmail />
          </React.Suspense>
        } />
        <Route path="/unauthorized" element={
          <React.Suspense fallback={<LoadingFallback />}>
            <Unauthorized />
          </React.Suspense>
        } />
        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route index element={
            <React.Suspense fallback={<LoadingFallback />}>
              <Dashboard />
            </React.Suspense>
          } />
          <Route path="appointments" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['patient', 'doctor', 'registrar']}>
                <Appointments />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="lab-results" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['patient', 'doctor', 'lab_staff']}>
                <RouteResolver />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="lab-referrals" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['lab_staff']}>
                <LabStaffReferrals />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="profile" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <Profile />
            </React.Suspense>
          } />
          <Route path="settings" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <Settings />
            </React.Suspense>
          } />
          <Route path="schedule" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['doctor', 'registrar']}>
                <Schedule />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="patient-appointment" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['patient']}>
                <PatientAppointment />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="doctors" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute>
                <DoctorList />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="patient-visit/:appointmentId" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['doctor']}>
                <PatientVisit />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="patient-visit" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['doctor']}>
                <PatientVisitList />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="patient-medical-history/:patientId" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['doctor']}>
                <PatientMedicalHistory />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="patients" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['doctor']}>
                <PatientList />
              </ProtectedRoute>
            </React.Suspense>
          } />
          
          {/* Маршруты регистратора */}
          <Route path="appointment-schedule" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['registrar']}>
                <DoctorScheduleForReg />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="patient/:patientId" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['registrar']}>
                <RegistrarPatientMedicalHistory />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="patient-medical-history/:patientId" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['registrar']}>
                <RegistrarPatientMedicalHistory />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="queue" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['registrar']}>
                <RegistrarQueue />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="patient-list" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['registrar']}>
                <RegistrarPatientList />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="reports" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['registrar']}>
                <RegistrarReports />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="registrar-appointment" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['registrar']}>
                <RegistrarAppointment />
              </ProtectedRoute>
            </React.Suspense>
          } />
          <Route path="unregistered-patient" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['registrar']}>
                <UnregisteredPatientForm />
              </ProtectedRoute>
            </React.Suspense>
          } />
          
          {/* Маршруты администратора */}
          <Route path="admin-profile" element={
            <React.Suspense fallback={<LoadingFallback />}>
              <ProtectedRoute requiredRoles={['admin']}>
                <AdminProfile />
              </ProtectedRoute>
            </React.Suspense>
          } />
          
          <Route path="/admin/doctors" element={<Doctors />} />
          <Route path="/admin/lab-staff" element={<LabStaff />} />
          <Route path="/admin/registrars" element={<Registrar />} />
          
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ThemeProvider>
  );
};

// Оборачиваем приложение в провайдеры контекста
function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <AppointmentProvider>
          <LabResultsProvider>
            <ThemedApp />
          </LabResultsProvider>
        </AppointmentProvider>
      </AuthProvider>
    </AppProvider>
  );
}

export default App; 