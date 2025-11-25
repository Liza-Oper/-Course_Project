import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Box, CssBaseline, AppBar, Toolbar, Typography, Drawer, List, ListItem, ListItemIcon, ListItemText, IconButton, Avatar, Divider, useMediaQuery, useTheme, Tooltip, Menu, MenuItem, Button, Alert, Snackbar
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import PersonIcon from '@mui/icons-material/Person';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import DashboardIcon from '@mui/icons-material/Dashboard';
import MenuIcon from '@mui/icons-material/Menu';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../ThemeToggle';
import api from '../../services/api';

const drawerWidth = 260;

const adminMenu = [
  {
    text: 'Врачи',
    icon: <PeopleIcon />,
    path: '/admin/doctors',
  },
  {
    text: 'Лаборанты',
    icon: <PeopleIcon />,
    path: '/admin/lab-staff',
  },
  {
    text: 'Регистраторы',
    icon: <PeopleIcon />,
    path: '/admin/registrars',
  },
  {
    text: 'Профиль',
    icon: <PersonIcon />,
    path: '/admin-profile',
  },
];

export default function AdminLayout() {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const location = useLocation();
  const { currentUser, logout } = useAuth();
  const [isFirstAdminLogin, setIsFirstAdminLogin] = useState(false);
  const [firstLoginSnackbarOpen, setFirstLoginSnackbarOpen] = useState(false);

  const isMenuOpen = Boolean(anchorEl);

  // Проверка первого входа администратора
  useEffect(() => {
    const checkAdminFirstLogin = async () => {
      try {
        const { data } = await api.get('/api/accounts/admin/check-first-login/');
        if (data.is_first_login) {
          setIsFirstAdminLogin(true);
          setFirstLoginSnackbarOpen(true);
        }
      } catch (error) {
        console.error('Ошибка при проверке первого входа:', error);
      }
    };
    
    checkAdminFirstLogin();
  }, []);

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

  const handleProfileRedirect = () => {
    navigate('/admin-profile');
    handleUserMenuClose();
    if (isFirstAdminLogin) {
      setFirstLoginSnackbarOpen(false);
    }
  };

  const handleFirstLoginSnackbarClose = () => {
    setFirstLoginSnackbarOpen(false);
  };

  // Проверка, активен ли пункт меню
  const isPathActive = (path) => location.pathname.startsWith(path);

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
          Админ-панель
        </Typography>
      </Box>
      <List sx={{ px: 2, py: 1, flexGrow: 1 }}>
        {adminMenu.map((item) => (
          <ListItem 
            button 
            key={item.text} 
            component={RouterLink} 
            to={item.path}
            selected={isPathActive(item.path)}
            sx={{ 
              borderRadius: 2,
              mb: 0.5,
              color: isPathActive(item.path) ? theme.palette.primary.main : theme.palette.text.primary,
              bgcolor: isPathActive(item.path) ? `${theme.palette.primary.main}10` : 'transparent',
              '&:hover': {
                bgcolor: isPathActive(item.path) ? `${theme.palette.primary.main}20` : theme.palette.action.hover,
              }
            }}
          >
            <ListItemIcon sx={{ 
              color: isPathActive(item.path) ? theme.palette.primary.main : theme.palette.text.primary,
              minWidth: 40
            }}>
              {item.icon}
            </ListItemIcon>
            <ListItemText primary={item.text} />
          </ListItem>
        ))}
      </List>
      <Divider />
      <Box sx={{ p: 2 }}>
        <Button
          variant="outlined"
          color="error"
          fullWidth
          startIcon={<ExitToAppIcon />}
          onClick={handleLogout}
        >
          Выйти
        </Button>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: theme.palette.background.default }}>
      <CssBaseline />
      <AppBar position="fixed" sx={{ zIndex: theme.zIndex.drawer + 1 }}>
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
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            Администратор
          </Typography>
          <ThemeToggle />
          <Tooltip title={currentUser?.email || ''}>
            <IconButton color="inherit" onClick={handleUserMenuOpen}>
              <Avatar>{currentUser?.first_name?.[0] || 'A'}</Avatar>
            </IconButton>
          </Tooltip>
          <Menu
            anchorEl={anchorEl}
            open={isMenuOpen}
            onClose={handleUserMenuClose}
          >
            <MenuItem onClick={handleProfileRedirect}>
              Профиль
            </MenuItem>
            <MenuItem onClick={handleLogout}>Выйти</MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
        aria-label="admin menu"
      >
        <Drawer
          variant={isMobile ? 'temporary' : 'permanent'}
          open={isMobile ? mobileOpen : true}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', md: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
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
          mt: 8,
        }}
      >
        {isFirstAdminLogin && location.pathname !== '/admin-profile' && (
          <Alert 
            severity="info" 
            sx={{ mb: 3 }}
            action={
              <Button 
                color="inherit" 
                size="small" 
                onClick={() => navigate('/admin-profile')}
              >
                Перейти в профиль
              </Button>
            }
          >
            Это ваш первый вход в систему. Пожалуйста, обновите ваш профиль и смените пароль.
          </Alert>
        )}
        <Outlet />
      </Box>

      <Snackbar 
        open={firstLoginSnackbarOpen} 
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        autoHideDuration={10000}
        onClose={handleFirstLoginSnackbarClose}
      >
        <Alert 
          onClose={handleFirstLoginSnackbarClose} 
          severity="info" 
          sx={{ width: '100%' }}
          action={
            <Button 
              color="inherit" 
              size="small" 
              onClick={handleProfileRedirect}
            >
              Обновить профиль
            </Button>
          }
        >
          Добро пожаловать! Это ваш первый вход в качестве администратора. Рекомендуем обновить ваш профиль.
        </Alert>
      </Snackbar>
    </Box>
  );
} 