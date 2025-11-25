import React from 'react';
import { useAuth } from '../context/AuthContext';
import ProfilePatient from './ProfilePatient';
import ProfileStaff from './ProfileStaff';
import { Container, Typography } from '@mui/material';

const Profile = () => {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return (
      <Container maxWidth="md">
        <Typography>Загрузка данных пользователя...</Typography>
      </Container>
    );
  }

  if (currentUser.role === 'patient') {
    return <ProfilePatient />;
  }

  // По умолчанию считаем, что все остальные роли — сотрудники
  return <ProfileStaff />;
};

export default Profile; 