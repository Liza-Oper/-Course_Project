import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Box, CssBaseline, AppBar, Toolbar, Typography, Drawer, List, ListItem, ListItemIcon, ListItemText, IconButton, Avatar, Divider, useMediaQuery, useTheme, Tooltip, Menu, MenuItem, Button
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import EventIcon from '@mui/icons-material/Event';
import ScienceIcon from '@mui/icons-material/Science';
import PersonIcon from '@mui/icons-material/Person';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import EventNoteIcon from '@mui/icons-material/EventNote';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import NotificationsIcon from '@mui/icons-material/Notifications';
import Badge from '@mui/material/Badge';
import MenuList from '@mui/material/MenuList';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import labResultsService from '../../services/labResultsService';
import AllAppointmentService from '../../services/for_appointments/All_Roles';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import ThemeToggle from '../ThemeToggle';
import api from '../../services/api';

const drawerWidth = 260;

const doctorMenu = [
  {
    text: 'Дашборд врача',
    icon: <DashboardIcon />,
    path: '/',
  },
  {
    text: 'Расписание приёмов',
    icon: <EventIcon />,
    path: '/appointments',
  },
  {
    text: 'Приём пациента',
    icon: <EventNoteIcon />,
    path: '/patient-visit',
  },
  {
    text: 'История болезней пациентов',
    icon: <MedicalServicesIcon />,
    path: '/patients',
  },
  {
    text: 'Редактирование графика',
    icon: <CalendarMonthIcon />,
    path: '/schedule',
  },
  {
    text: 'Профиль',
    icon: <PersonIcon />,
    path: '/profile',
  },
];

export default function DoctorLayout() {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const location = useLocation();
  const { currentUser, logout } = useAuth();
  const [notifAnchorEl, setNotifAnchorEl] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const isMenuOpen = Boolean(anchorEl);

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

  const handleNotifOpen = (e) => setNotifAnchorEl(e.currentTarget);
  const handleNotifClose = () => setNotifAnchorEl(null);

  const handleMarkAsRead = async (notif) => {
    try {
      if (notif.type === 'lab') {
        // Если это уведомление с результатом анализа
        if (notif.id) {
          // Если это непосредственно результат анализа
          await labResultsService.markResultAsViewed(notif.id);
        } else if (notif.notification_id) {
          // Если это уведомление из таблицы notifications
          await labResultsService.markNotificationsAsRead([notif.notification_id]);
        }
      } else if (notif.type === 'appointment') {
        // Если это уведомление о приёме
        const notificationId = notif.id || notif.notification_id;
        if (notificationId) {
          await AllAppointmentService.markAppointmentNotificationAsRead(notificationId);
        }
      }
      
      // Обновляем UI независимо от типа уведомления
      setNotifications(prev => prev.map(n => {
        // Проверяем соответствие по обоим идентификаторам
        if ((notif.id && n.id === notif.id) || 
            (notif.notification_id && n.notification_id === notif.notification_id)) {
          return { ...n, read: true, is_read: true };
        }
        return n;
      }));
      
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Ошибка при отметке уведомления как прочитанного:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      // Отмечаем все уведомления как прочитанные из обеих таблиц
      await Promise.all([
        labResultsService.markAllNotificationsAsRead(),
        AllAppointmentService.markAllAppointmentNotificationsAsRead()
      ]);
      
      // Обновляем UI
      setNotifications(prev => prev.map(n => ({ ...n, read: true, is_read: true })));
      setUnreadCount(0);
      handleNotifClose();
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
        {doctorMenu.map((item) => {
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

  // Загрузка уведомлений (анализы + приемы)
  useEffect(() => {
    const fetchAllNotifications = async () => {
      if (!currentUser || currentUser.role !== 'doctor') {
        console.log('Пользователь не аутентифицирован или не является врачом');
        return;
      }

      console.log('Начинаем загрузку уведомлений для врача', currentUser);
      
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
          type: 'lab',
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
    
    if (currentUser && currentUser.role === 'doctor') {
      fetchAllNotifications();
      
      // Обновляем каждую минуту
      const interval = setInterval(fetchAllNotifications, 60000);
      return () => clearInterval(interval);
    }
  }, [currentUser]);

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
                Врач
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              {/* Значок уведомлений */}
              <Tooltip title="Уведомления">
                <IconButton color="inherit" onClick={handleNotifOpen} sx={{ mr: 1 }}>
                  <Badge badgeContent={unreadCount} color="error">
                    <NotificationsIcon />
                  </Badge>
                </IconButton>
              </Tooltip>
              <Menu
                anchorEl={notifAnchorEl}
                open={Boolean(notifAnchorEl)}
                onClose={handleNotifClose}
                PaperProps={{ sx: { width: 340 } }}
              >
                <Box display="flex" justifyContent="space-between" alignItems="center" px={2} py={1}>
                  <Typography variant="subtitle1" color="primary">
                    Уведомления
                  </Typography>
                  {unreadCount > 0 && (
                    <Button size="small" onClick={handleMarkAllAsRead}>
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
                {notifications.filter(notif => !notif.read).map((notif) => (
                  <MenuItem 
                    key={`${notif.type}-${notif.id || notif.notification_id || Math.random()}`} 
                    sx={{
                      display: 'block',
                      whiteSpace: 'normal',
                      py: 1,
                      bgcolor: `${theme.palette.primary.main}10`,
                      borderBottom: '1px solid rgba(0,0,0,0.08)'
                    }}
                  >
                    <Typography variant="body2" fontWeight="bold" gutterBottom>
                      {notif.message}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {notif.created_at ? new Date(notif.created_at).toLocaleString() : (notif.date ? new Date(notif.date).toLocaleString() : '')}
                    </Typography>
                    <Box display="flex" justifyContent="flex-end" mt={1}>
                      <Button size="small" onClick={() => handleMarkAsRead(notif)}>
                        Прочитано
                      </Button>
                    </Box>
                  </MenuItem>
                ))}
              </Menu>
              {/* Конец уведомлений */}
              <ThemeToggle sx={{ mr: 1 }} />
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