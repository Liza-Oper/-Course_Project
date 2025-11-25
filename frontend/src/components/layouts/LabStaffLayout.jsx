import React, { useState, useEffect, useCallback } from 'react';
import { Outlet, useLocation, Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Box, CssBaseline, AppBar, Toolbar, Typography, Drawer, List, ListItem, ListItemIcon, ListItemText, IconButton, Avatar, Divider, useMediaQuery, useTheme, Tooltip, Menu, MenuItem, Button, Badge, Popover
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ScienceIcon from '@mui/icons-material/Science';
import AssignmentIcon from '@mui/icons-material/Assignment';
import PersonIcon from '@mui/icons-material/Person';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import NotificationsIcon from '@mui/icons-material/Notifications';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import ThemeToggle from '../ThemeToggle';
import { labResultsService } from '../../services';

const drawerWidth = 260;

const labStaffMenu = [
  {
    text: 'Дашборд',
    icon: <DashboardIcon />,
    path: '/',
  },
  {
    text: 'Направления на анализы',
    icon: <AssignmentIcon />,
    path: '/lab-referrals',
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

export default function LabStaffLayout() {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [notificationAnchorEl, setNotificationAnchorEl] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();
  const { currentUser, logout } = useAuth();

  const isMenuOpen = Boolean(anchorEl);
  const isNotificationsOpen = Boolean(notificationAnchorEl);

  // Загрузка уведомлений
  const fetchNotifications = useCallback(async () => {
    try {
      // Получаем уведомления о лабораторных результатах
      const notes = await labResultsService.getLatestNotifications(5);
      
      // Нормализуем формат данных
      const labNotesData = Array.isArray(notes) ? notes : (notes.results || []);
      
      setNotifications(labNotesData);
      
      // Подсчет непрочитанных уведомлений
      setUnreadCount(labNotesData.filter(note => !note.is_read).length);
    } catch (error) {
      console.error('Ошибка при получении уведомлений:', error);
      setNotifications([]);
      setUnreadCount(0);
    }
  }, []);

  // Загрузка уведомлений при монтировании и каждые 5 минут
  useEffect(() => {
    fetchNotifications();
    
    // Интервал обновления каждые 5 минут
    const interval = setInterval(() => {
      fetchNotifications();
    }, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, [fetchNotifications]);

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
  
  // Обработчики для уведомлений
  const handleNotificationsOpen = (event) => {
    setNotificationAnchorEl(event.currentTarget);
  };
  
  const handleNotificationsClose = () => {
    setNotificationAnchorEl(null);
  };
  
  // Отметить все уведомления как прочитанные
  const handleMarkAllAsRead = async () => {
    if (unreadCount > 0) {
      // Обновляем локальное состояние
      setNotifications(prev => prev.map(note => ({ ...note, is_read: true })));
      setUnreadCount(0);
      
      // Помечаем уведомления о результатах анализов как прочитанные
      try {
        await labResultsService.markAllNotificationsAsRead();
      } catch (error) {
        console.error('Ошибка при отметке уведомлений об анализах как прочитанных:', error);
      }
    }
  };
  
  const handleNotificationClick = (notification) => {
    // Отмечаем уведомление как прочитанное на сервере
    if (!notification.is_read) {
      // Обновляем локальное состояние
      setNotifications(prev => 
        prev.map(note => 
          note.notification_id === notification.notification_id ? { ...note, is_read: true } : note
        )
      );
      
      // Отправляем запрос на сервер для обновления состояния
      const notificationIds = [notification.notification_id];
      labResultsService.markNotificationsAsRead(notificationIds).catch(error => {
        console.error('Ошибка при отметке уведомления как прочитанного:', error);
      });
      
      // Уменьшаем счетчик непрочитанных
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
    
    // Навигация в зависимости от типа уведомления
    if (notification.notification_type === 'lab_result') {
      // Перенаправляем на страницу результатов
      handleNotificationsClose();
      navigate('/lab-results');
    } else {
      handleNotificationsClose();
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
        {labStaffMenu.map((item) => {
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
                Сотрудник лаборатории
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <ThemeToggle sx={{ mr: 1 }} />
              
              {/* Значок уведомлений */}
              <Tooltip title="Уведомления">
                <IconButton 
                  color="inherit" 
                  onClick={handleNotificationsOpen} 
                  sx={{ mr: 1 }}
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
          
          {/* Меню уведомлений */}
          <Popover
            open={isNotificationsOpen}
            anchorEl={notificationAnchorEl}
            onClose={handleNotificationsClose}
            anchorOrigin={{
              vertical: 'bottom',
              horizontal: 'right',
            }}
            transformOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            PaperProps={{
              elevation: 3,
              sx: {
                width: 320,
                maxHeight: 400,
                overflow: 'auto',
                mt: 1.5,
                '& .MuiList-root': {
                  p: 1,
                }
              }
            }}
          >
            <Typography variant="h6" sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
              Важные уведомления
              {unreadCount > 0 && (
                <Button 
                  size="small" 
                  sx={{ ml: 2 }}
                  onClick={handleMarkAllAsRead}
                >
                  Прочитать все
                </Button>
              )}
            </Typography>
            <List>
              {notifications.length === 0 ? (
                <ListItem>
                  <ListItemText primary="Нет важных уведомлений" />
                </ListItem>
              ) : (
                notifications.map((note) => (
                  <ListItem 
                    key={note.notification_id} 
                    button 
                    onClick={() => handleNotificationClick(note)}
                    sx={{ 
                      borderRadius: 1,
                      mb: 1,
                      bgcolor: note.is_read ? 'transparent' : `${theme.palette.primary.main}05`,
                    }}
                  >
                    <ListItemText 
                      primary={note.message}
                      secondary={note.created_at ? new Date(note.created_at).toLocaleString('ru-RU') : ''}
                      primaryTypographyProps={{
                        fontWeight: note.is_read ? 'normal' : 'bold'
                      }}
                    />
                  </ListItem>
                ))
              )}
            </List>
          </Popover>
          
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