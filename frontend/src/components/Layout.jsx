import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Outlet } from 'react-router-dom';
import DoctorLayout from './layouts/DoctorLayout';
import PatientLayout from './layouts/PatientLayout';
import RegistrarLayout from './layouts/RegistrarLayout';
import LabStaffLayout from './layouts/LabStaffLayout';
import AdminLayout from './layouts/AdminLayout';

export default function Layout() {
  const { currentUser } = useAuth();

  if (!currentUser) {
    // Можно добавить спиннер или редирект на логин
    return null;
  }

  switch (currentUser.role) {
    case 'doctor':
      return <DoctorLayout><Outlet /></DoctorLayout>;
    case 'patient':
      return <PatientLayout><Outlet /></PatientLayout>;
    case 'registrar':
      return <RegistrarLayout><Outlet /></RegistrarLayout>;
    case 'lab_staff':
      return <LabStaffLayout><Outlet /></LabStaffLayout>;
    case 'admin':
      return <AdminLayout><Outlet /></AdminLayout>;
    default:
      return <div>Нет доступа</div>;
  }
} 