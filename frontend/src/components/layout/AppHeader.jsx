import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useApp } from '../../contexts/AppContext';
import { DashboardIcon, PersonIcon, SettingsIcon } from '../../icons';

// Определение меню для различных ролей
const patientMenu = [
  // ... existing menu items ...
];

const registrarMenu = [
  // ... existing menu items ...
];

const doctorMenu = [
  // ... existing menu items ...
];

const labStaffMenu = [
  // ... existing menu items ...
];

const adminMenu = [
  { label: 'Панель управления', icon: <DashboardIcon />, path: '/' },
  { label: 'Профиль администратора', icon: <PersonIcon />, path: '/admin-profile' },
  { label: 'Настройки', icon: <SettingsIcon />, path: '/settings' },
];

function AppHeader({ open, handleDrawerOpen }) {
  const { currentUser, logout, isPatient, isDoctor, isRegistrar, isLabStaff, isAdmin } = useAuth();
  const { toggleDarkMode, darkMode } = useApp();
  const [anchorEl, setAnchorEl] = useState(null);
  const [mobileAnchorEl, setMobileAnchorEl] = useState(null);
  
  // Выбираем меню в зависимости от роли пользователя
  const getMenuForRole = () => {
    if (isAdmin()) return adminMenu;
    if (isPatient()) return patientMenu;
    if (isDoctor()) return doctorMenu;
    if (isRegistrar()) return registrarMenu;
    if (isLabStaff()) return labStaffMenu;
    return [];
  };

  // ... existing code ...
}

export default AppHeader; 