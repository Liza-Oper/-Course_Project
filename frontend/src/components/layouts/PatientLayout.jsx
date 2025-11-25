import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Box, CssBaseline, AppBar, Toolbar, Typography, Drawer, List, ListItem, ListItemIcon, ListItemText, IconButton, Avatar, Divider, useMediaQuery, useTheme, Tooltip, Menu, MenuItem, Button, Badge
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import EventIcon from '@mui/icons-material/Event';
import ScienceIcon from '@mui/icons-material/Science';
import PersonIcon from '@mui/icons-material/Person';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import NotificationsIcon from '@mui/icons-material/Notifications';
import { useAuth } from '../../context/AuthContext';
import { useAppointment } from '../../context/AppointmentContext';
import { useApp } from '../../context/AppContext';
import ThemeToggle from '../ThemeToggle';
import api from '../../services/api';

const drawerWidth = 260;

const patientMenu = [
  {
    text: 'Дашборд',
    icon: <DashboardIcon />,
    path: '/',
  },
  {
    text: 'Записи на прием',
    icon: <EventIcon />,
    path: '/appointments',
  },
  {
    text: 'Запись на прием',
    icon: <AddCircleIcon />,
    path: '/patient-appointment',
  },
  {
    text: 'Результаты анализов',
    icon: <ScienceIcon />,
    path: '/lab-results',
  },
  {
    text: 'Профиль',
    icon: <PersonIcon />,
    path: '/profile',
  },
];

export default function PatientLayout() {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [notificationsAnchorEl, setNotificationsAnchorEl] = useState(null);
  const location = useLocation();
  const { currentUser, logout } = useAuth();
  
  // Локальный стейт для уведомлений
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchAllNotifications = async () => {
      if (!currentUser || currentUser.role !== 'patient') {
        console.log('Пользователь не аутентифицирован или не является пациентом');
        return;
      }

      console.log('Начинаем загрузку уведомлений для пациента', currentUser);
      
      try {
        // Пытаемся загрузить уведомления о лабораторных результатах
        let labResults = [];
        try {
          const response = await api.get('/api/lab-results/notifications/');
          console.log('Ответ API для уведомлений о лабораторных результатах:', response.data);
          
          if (response.data && response.data.results && Array.isArray(response.data.results)) {
            labResults = response.data.results;
          } else if (Array.isArray(response.data)) {
            labResults = response.data;
          }
        } catch (error) {
          console.error('Ошибка при загрузке уведомлений о лабораторных результатах:', error);
        }
        
        // Пытаемся загрузить уведомления о приёмах
        let appointmentNotifs = [];
        try {
          const response = await api.get('/api/appointments/notifications/');
          console.log('Ответ API для уведомлений о приёмах:', response.data);
          
          if (response.data && response.data.results && Array.isArray(response.data.results)) {
            appointmentNotifs = response.data.results;
          } else if (Array.isArray(response.data)) {
            appointmentNotifs = response.data;
          }
        } catch (error) {
          console.error('Ошибка при загрузке уведомлений о приёмах:', error);
        }
        
        console.log('Получены уведомления о лаб. результатах:', labResults);
        console.log('Получены уведомления о приёмах:', appointmentNotifs);
        
        // Преобразуем уведомления в единый формат
        const formattedLabResults = labResults.map(item => ({
          id: item.notification_id || item.id,
          notification_id: item.notification_id || item.id,
          message: item.message || 'Новый результат анализа',
          type: 'lab_result',
          created_at: item.created_at || item.sent_at || new Date().toISOString(),
          read: item.is_read || false,
          notification_type: 'lab_result'
        }));
        
        const formattedAppointments = appointmentNotifs.map(item => ({
          id: item.notification_id || item.id,
          notification_id: item.notification_id || item.id,
          message: item.message || 'Уведомление о приёме',
          type: 'appointment',
          created_at: item.created_at || item.sent_at || new Date().toISOString(),
          read: item.is_read || false,
          notification_type: 'appointment'
        }));
        
        // Объединяем все уведомления и сортируем по дате
        const allNotifications = [...formattedLabResults, ...formattedAppointments]
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        
        console.log('Объединенные и отформатированные уведомления:', allNotifications);
        
        // Обновляем состояние
        setNotifications(allNotifications);
        setUnreadCount(allNotifications.filter(notif => !notif.read).length);
      } catch (error) {
        console.error('Ошибка при загрузке уведомлений:', error);
      }
    };
    
    if (currentUser && currentUser.role === 'patient') {
      fetchAllNotifications();
      
      // Обновляем каждую минуту
      const interval = setInterval(fetchAllNotifications, 60000);
      return () => clearInterval(interval);
    }
  }, [currentUser]);

  const isMenuOpen = Boolean(anchorEl);
  const isNotificationsMenuOpen = Boolean(notificationsAnchorEl);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  const handleUserMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleUserMenuClose = () => {
    setAnchorEl(null);
  };

  const handleNotificationsOpen = (event) => {
    setNotificationsAnchorEl(event.currentTarget);
  };

  const handleNotificationsClose = () => {
    setNotificationsAnchorEl(null);
  };

  const handleNotificationClick = async (notification) => {
    try {
      console.log('Обработка клика по уведомлению:', notification);
      
      if (notification.type === 'lab_result' || notification.notification_type === 'lab_result') {
        // Отметить лабораторное уведомление как прочитанное
        if (notification.notification_id) {
          try {
            await api.post('/api/lab-results/notifications/mark-read/', {
              notification_ids: [notification.notification_id]
            });
            console.log('Уведомление о лаб. результате отмечено как прочитанное');
          } catch (error) {
            console.error('Ошибка при отметке уведомления о лаб. результате:', error);
          }
        }
        
        // Переход на страницу с результатами
        navigate('/lab-results');
      } else {
        // Отметить уведомление о приёме как прочитанное
        if (notification.notification_id) {
          try {
            await api.post(`/api/appointments/notifications/${notification.notification_id}/mark-read/`);
            console.log('Уведомление о приёме отмечено как прочитанное');
          } catch (error) {
            console.error('Ошибка при отметке уведомления о приёме:', error);
          }
        }
        
        // Переход на страницу с записями на приём
        navigate('/appointments');
      }
      
      // Обновляем локальный стейт
      setNotifications(prev => 
        prev.map(n => 
          n.notification_id === notification.notification_id ? {...n, read: true} : n
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
      
      // Закрываем меню
      handleNotificationsClose();
    } catch (error) {
      console.error('Ошибка при обработке уведомления:', error);
    }
  };

  const handleMarkAllNotificationsAsRead = async () => {
    try {
      console.log('Отмечаем все уведомления как прочитанные');
      
      // Отмечаем все уведомления о результатах анализов как прочитанные
      try {
        await api.post('/api/lab-results/notifications/mark-read/');
        console.log('Уведомления о лаб. результатах отмечены как прочитанные');
      } catch (error) {
        console.error('Ошибка при отметке всех уведомлений о лаб. результатах:', error);
      }
      
      // Отмечаем все уведомления о приёмах как прочитанные
      try {
        await api.post('/api/appointments/notifications/mark-all-read/');
        console.log('Уведомления о приёмах отмечены как прочитанные');
      } catch (error) {
        console.error('Ошибка при отметке всех уведомлений о приёмах:', error);
      }
      
      // Обновляем локальный стейт
      setNotifications(prev => prev.map(n => ({...n, read: true})));
      setUnreadCount(0);
      
      // Закрываем меню
      handleNotificationsClose();
    } catch (error) {
      console.error('Ошибка при отметке всех уведомлений как прочитанных:', error);
    }
  };

  const drawer = (
    <Box sx={{ overflow: 'auto', display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box 
        sx={{ 
          p: 2, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          borderBottom: `1px solid ${theme.palette.divider}`,
          pb: 3,
          mb: 1
        }}
      >
        <Typography variant="h5" component="div" sx={{ fontWeight: 'bold', color: theme.palette.primary.main }}>
          Поликлиника
        </Typography>
      </Box>
      <List sx={{ px: 2, py: 1, flexGrow: 1 }}>
        {patientMenu.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <ListItem 
              button 
              key={item.text} 
              component={RouterLink} 
              to={item.path}
              selected={isActive}
              sx={{ 
                borderRadius: 2,
                mb: 0.5,
                color: isActive ? theme.palette.primary.main : theme.palette.text.primary,
                bgcolor: isActive ? `${theme.palette.primary.main}10` : 'transparent',
                '&:hover': {
                  bgcolor: isActive ? `${theme.palette.primary.main}20` : theme.palette.action.hover,
                }
              }}
            >
              <ListItemIcon sx={{ 
                color: isActive ? theme.palette.primary.main : theme.palette.text.primary,
                minWidth: 40
              }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItem>
          );
        })}
      </List>
      <Box sx={{ px: 2, py: 3, mt: 'auto' }}>
        <Divider sx={{ mb: 3 }} />
        <ListItem 
          button 
          onClick={handleLogout}
          sx={{ 
            borderRadius: 2,
            color: theme.palette.error.main,
            '&:hover': {
              bgcolor: `${theme.palette.error.main}10`,
            }
          }}
        >
          <ListItemIcon sx={{ color: theme.palette.error.main, minWidth: 40 }}>
            <ExitToAppIcon />
          </ListItemIcon>
          <ListItemText primary="Выход" />
        </ListItem>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />
      <AppBar 
        position="fixed" 
        elevation={0}
        sx={{ 
          width: { md: `calc(100% - ${drawerWidth}px)` }, 
          ml: { md: `${drawerWidth}px` },
          bgcolor: 'background.paper',
          color: 'text.primary',
          borderBottom: `1px solid ${theme.palette.divider}`
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <Box>
              <Typography 
                variant="h6" 
                noWrap 
                component="div"
                sx={{ display: { xs: 'none', sm: 'block' } }}
              >
                {currentUser ? `${currentUser.last_name} ${currentUser.first_name}` : 'Пользователь'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Пациент
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <ThemeToggle sx={{ mr: 1 }} />
              <Tooltip title="Уведомления">
                <IconButton 
                  color="inherit" 
                  onClick={handleNotificationsOpen}
                  sx={{ ml: 1 }}
                >
                  <Badge badgeContent={unreadCount} color="error">
                    <NotificationsIcon />
                  </Badge>
                </IconButton>
              </Tooltip>
              <Tooltip title="Аккаунт">
                <IconButton
                  aria-label="account"
                  aria-controls="user-menu"
                  aria-haspopup="true"
                  onClick={handleUserMenuOpen}
                  sx={{ ml: 1 }}
                >
                  <Avatar 
                    alt={currentUser?.first_name || 'User'} 
                    src="/static/images/avatar/1.jpg" 
                    sx={{ width: 32, height: 32 }}
                  />
                  <KeyboardArrowDownIcon fontSize="small" sx={{ ml: 0.5 }} />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
          {/* Меню пользователя */}
          <Menu
            anchorEl={anchorEl}
            id="user-menu"
            open={isMenuOpen}
            onClose={handleUserMenuClose}
            onClick={handleUserMenuClose}
            PaperProps={{
              elevation: 3,
              sx: {
                overflow: 'visible',
                filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.08))',
                mt: 1.5,
                width: 200,
                borderRadius: 2,
                '& .MuiAvatar-root': {
                  width: 32,
                  height: 32,
                  ml: -0.5,
                  mr: 1,
                },
              },
            }}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          >
            <MenuItem component={RouterLink} to="/profile">
              <PersonIcon fontSize="small" sx={{ mr: 2 }} />
              Профиль
            </MenuItem>
            <Divider />
            <MenuItem onClick={handleLogout}>
              <ExitToAppIcon fontSize="small" sx={{ mr: 2 }} />
              Выход
            </MenuItem>
          </Menu>
          {/* Меню уведомлений для пациента */}
          <Menu 
            anchorEl={notificationsAnchorEl} 
            open={isNotificationsMenuOpen} 
            onClose={handleNotificationsClose}
            PaperProps={{
              style: {
                maxHeight: 'calc(100vh - 100px)',
                width: '350px',
                overflowY: 'auto'
              },
            }}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="center" px={2} py={1}>
              <Typography variant="subtitle1" color="primary">
                Уведомления
              </Typography>
              {notifications.length > 0 && (
                <Button size="small" onClick={handleMarkAllNotificationsAsRead}>
                  Прочитать все
                </Button>
              )}
            </Box>
            <Divider />
            {notifications.length === 0 && (
              <MenuItem>
                <Typography variant="body2" color="textSecondary">
                  Нет уведомлений
                </Typography>
              </MenuItem>
            )}
            {notifications.filter(n => !n.read).length === 0 && notifications.length > 0 && (
              <MenuItem>
                <Typography variant="body2" color="textSecondary">
                  Нет непрочитанных уведомлений
                </Typography>
              </MenuItem>
            )}
            {notifications.filter(notification => !notification.read).map((notification) => (
              <MenuItem 
                key={notification.id || notification.notification_id} 
                sx={{ 
                  display: 'block', 
                  whiteSpace: 'normal', 
                  py: 1, 
                  bgcolor: `${theme.palette.primary.main}10`,
                  borderBottom: '1px solid rgba(0,0,0,0.08)'
                }}
              >
                <Typography variant="body2" fontWeight="bold">
                  {notification.message}
                </Typography>
                <Typography variant="caption" color="textSecondary" sx={{ mt: 0.5, display: 'block' }}>
                  {new Date(notification.created_at).toLocaleString()}
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                  <Button 
                    size="small" 
                    onClick={async (e) => {
                      e.stopPropagation();
                      await handleNotificationClick(notification);
                    }}
                  >
                    Прочитано
                  </Button>
                </Box>
              </MenuItem>
            ))}
          </Menu>
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { 
              boxSizing: 'border-box', 
              width: drawerWidth,
              borderRight: `1px solid ${theme.palette.divider}`
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { 
              boxSizing: 'border-box', 
              width: drawerWidth,
              borderRight: `1px solid ${theme.palette.divider}`
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{ 
          flexGrow: 1, 
          p: 3, 
          width: { md: `calc(100% - ${drawerWidth}px)` },
          mt: '64px',
          backgroundColor: theme.palette.background.default,
          minHeight: 'calc(100vh - 64px)'
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
} 