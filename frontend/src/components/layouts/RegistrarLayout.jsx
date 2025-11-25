import React, { useState } from 'react';
import { Outlet, useLocation, Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Box, CssBaseline, AppBar, Toolbar, Typography, Drawer, List, ListItem, ListItemIcon, ListItemText, IconButton, Avatar, Divider, useMediaQuery, useTheme, Tooltip, Menu, MenuItem, Button, Collapse
} from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CreateIcon from '@mui/icons-material/Create';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import EventIcon from '@mui/icons-material/Event';
import PersonIcon from '@mui/icons-material/Person';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import PeopleIcon from '@mui/icons-material/People';
import BarChartIcon from '@mui/icons-material/BarChart';
import QueueIcon from '@mui/icons-material/Queue';
import HistoryIcon from '@mui/icons-material/History';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import RegistrarNotifications from '../RegistrarNotifications';
import ThemeToggle from '../ThemeToggle';

const drawerWidth = 260;

const registrarMenu = [
  {
    text: 'Дашборд',
    icon: <DashboardIcon />,
    path: '/',
  },
  {
  text: 'Записи на приём',
  icon: <AssignmentIcon />,
  submenu: [
    {
      text: 'Управление записями',
      icon: <QueueIcon />,
      path: '/queue',
    },
    {
      text: 'Для незарег. пациентов',
      icon: <CreateIcon />,
      path: '/unregistered-patient',
    }
  ]
  },
  {
    text: 'Список пациентов',
    icon: <PeopleIcon />,
    path: '/patient-list',
  },
  {
    text: 'Врачи',
    icon: <MedicalServicesIcon />,
    submenu: [
      {
        text: 'Список врачей',
        icon: <MedicalServicesIcon />,
        path: '/doctors',
      },
      {
        text: 'Расписание врачей',
        icon: <CalendarMonthIcon />,
        path: '/appointment-schedule',
      }
    ]
  },
  {
    text: 'Отчеты',
    icon: <BarChartIcon />,
    path: '/reports',
  },
  {
    text: 'Профиль',
    icon: <PersonIcon />,
    path: '/profile',
  },
];

export default function RegistrarLayout() {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const location = useLocation();
  const { currentUser, logout } = useAuth();
  
  // Состояние для открытых подменю
  const [openSubmenus, setOpenSubmenus] = useState({});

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
  
  // Обработчик клика по меню с подменю
  const handleSubmenuToggle = (text) => {
    setOpenSubmenus(prev => ({
      ...prev,
      [text]: !prev[text]
    }));
  };
  
  // Проверка, является ли путь или его подпуть активным
  const isPathActive = (path) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };
  
  // Проверка, открыто ли подменю по умолчанию (если активен один из его пунктов)
  const isSubmenuDefaultOpen = (submenuItems) => {
    return submenuItems.some(item => isPathActive(item.path));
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
        {registrarMenu.map((item) => {
          // Проверяем, является ли этот пункт меню или его подменю активным
          const isActive = item.path ? isPathActive(item.path) : item.submenu ? isSubmenuDefaultOpen(item.submenu) : false;
          
          // Инициализируем состояние открытости подменю при первом рендере
          if (item.submenu && isSubmenuDefaultOpen(item.submenu) && openSubmenus[item.text] === undefined) {
            setOpenSubmenus(prev => ({
              ...prev,
              [item.text]: true
            }));
          }
          
          return (
            <React.Fragment key={item.text}>
              <ListItem 
                button 
                component={item.path ? RouterLink : 'div'}
                to={item.path}
                selected={isActive}
                onClick={() => item.submenu ? handleSubmenuToggle(item.text) : null}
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
                {item.submenu && (openSubmenus[item.text] ? <ExpandLess /> : <ExpandMore />)}
              </ListItem>
              
              {/* Подменю */}
              {item.submenu && (
                <Collapse in={openSubmenus[item.text]} timeout="auto" unmountOnExit>
                  <List component="div" disablePadding>
                    {item.submenu.map((subItem) => {
                      const isSubActive = isPathActive(subItem.path);
                      return (
                        <ListItem 
                          button 
                          key={subItem.text} 
                          component={RouterLink} 
                          to={subItem.path}
                          selected={isSubActive}
                          sx={{ 
                            pl: 4,
                            borderRadius: 2,
                            mb: 0.5,
                            color: isSubActive ? theme.palette.primary.main : theme.palette.text.primary,
                            bgcolor: isSubActive ? `${theme.palette.primary.main}10` : 'transparent',
                            '&:hover': {
                              bgcolor: isSubActive ? `${theme.palette.primary.main}20` : theme.palette.action.hover,
                            }
                          }}
                        >
                          <ListItemIcon sx={{ 
                            color: isSubActive ? theme.palette.primary.main : theme.palette.text.primary,
                            minWidth: 30,
                            fontSize: '0.9rem'
                          }}>
                            {subItem.icon}
                          </ListItemIcon>
                          <ListItemText 
                            primary={subItem.text}
                            primaryTypographyProps={{ fontSize: '0.9rem' }}
                          />
                        </ListItem>
                      );
                    })}
                  </List>
                </Collapse>
              )}
            </React.Fragment>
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
                {currentUser ? `${currentUser.last_name} ${currentUser.first_name}${currentUser.patronymic ? ` ${currentUser.patronymic}` : ''}` : 'Пользователь'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Регистратор
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <ThemeToggle sx={{ mr: 1 }} />
              <RegistrarNotifications />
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
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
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
          ModalProps={{
            keepMounted: true, // Better open performance on mobile.
          }}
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
      <Menu
        id="user-menu"
        anchorEl={anchorEl}
        keepMounted
        open={isMenuOpen}
        onClose={handleUserMenuClose}
        PaperProps={{
          sx: {
            mt: 1.5,
            minWidth: 180,
          },
        }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem onClick={() => { handleUserMenuClose(); navigate('/profile'); }}>
          <ListItemIcon>
            <PersonIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Профиль" />
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <ExitToAppIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Выход" />
        </MenuItem>
      </Menu>
      <Box
        component="main"
        sx={{ 
          flexGrow: 1, 
          p: 3, 
          width: { md: `calc(100% - ${drawerWidth}px)` },
          minHeight: '100vh',
          bgcolor: theme.palette.mode === 'light' ? '#f5f5f9' : theme.palette.background.default,
        }}
      >
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
} 