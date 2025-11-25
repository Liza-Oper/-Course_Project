import React, { useEffect } from 'react';
import { Box, Typography, Paper, Container, CircularProgress } from '@mui/material';
import { useAuth } from '../../context/AuthContext';
import PatientAppointments from './PatientAppointments';
import DoctorAppointments from './DoctorAppointments';
import RegistrarAppointments from './RegistrarAppointments';

/**
 * Корневой компонент для страницы записей на прием
 * Выбирает нужный компонент в зависимости от роли пользователя
 */
const AppointmentsRoot = () => {
  const { currentUser, isDoctor, isPatient, isRegistrar, loading } = useAuth();

  // Определение роли пользователя
  const getUserRole = () => {
    if (isPatient()) return 'patient';
    if (isDoctor()) return 'doctor';
    if (isRegistrar()) return 'registrar';
    return 'unknown';
  };

  // Компонент загрузки
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  // Выбор компонента в зависимости от роли
  const role = getUserRole();
  
  switch (role) {
    case 'patient':
      return <PatientAppointments />;
    case 'doctor':
      return <DoctorAppointments />;
    case 'registrar':
      return <RegistrarAppointments />;
    default:
      return (
        <Container maxWidth="md" sx={{ mt: 4 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h5" component="h1" align="center">
              Доступ запрещен
            </Typography>
            <Typography variant="body1" align="center" sx={{ mt: 2 }}>
              У вас нет доступа к этому разделу. Пожалуйста, обратитесь к администратору.
            </Typography>
          </Paper>
        </Container>
      );
  }
};

export default AppointmentsRoot; 