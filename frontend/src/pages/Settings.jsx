import React from 'react';
import { 
  Container, 
  Typography, 
  Paper, 
  Box, 
  Switch, 
  FormControlLabel,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction
} from '@mui/material';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import NotificationsIcon from '@mui/icons-material/Notifications';
import LockIcon from '@mui/icons-material/Lock';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useApp } from '../context/AppContext';

const Settings = () => {
  const { darkMode, toggleDarkMode } = useApp();

  return (
    <Container maxWidth="md">
      <Typography variant="h4" component="h1" gutterBottom>
        Настройки
      </Typography>
      
      <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          Персонализация
        </Typography>
        <Divider sx={{ mb: 2 }} />
        
        <List>
          <ListItem>
            <ListItemIcon>
              <DarkModeIcon />
            </ListItemIcon>
            <ListItemText 
              primary="Тёмная тема" 
              secondary="Изменить тему оформления приложения"
            />
            <ListItemSecondaryAction>
              <Switch
                edge="end"
                checked={darkMode}
                onChange={toggleDarkMode}
                inputProps={{ 'aria-labelledby': 'switch-dark-mode' }}
              />
            </ListItemSecondaryAction>
          </ListItem>
        </List>
      </Paper>
      
      <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          Уведомления
        </Typography>
        <Divider sx={{ mb: 2 }} />
        
        <List>
          <ListItem>
            <ListItemIcon>
              <NotificationsIcon />
            </ListItemIcon>
            <ListItemText 
              primary="Push-уведомления" 
              secondary="Получать уведомления о новых записях и результатах"
            />
            <ListItemSecondaryAction>
              <Switch
                edge="end"
                defaultChecked
                inputProps={{ 'aria-labelledby': 'switch-notifications' }}
              />
            </ListItemSecondaryAction>
          </ListItem>
          
          <ListItem>
            <ListItemIcon>
              <NotificationsIcon />
            </ListItemIcon>
            <ListItemText 
              primary="Email-уведомления" 
              secondary="Получать уведомления по электронной почте"
            />
            <ListItemSecondaryAction>
              <Switch
                edge="end"
                defaultChecked
                inputProps={{ 'aria-labelledby': 'switch-email-notifications' }}
              />
            </ListItemSecondaryAction>
          </ListItem>
        </List>
      </Paper>
      
      <Paper elevation={3} sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Конфиденциальность и безопасность
        </Typography>
        <Divider sx={{ mb: 2 }} />
        
        <List>
          <ListItem>
            <ListItemIcon>
              <LockIcon />
            </ListItemIcon>
            <ListItemText 
              primary="Двухфакторная аутентификация" 
              secondary="Повышенная безопасность вашего аккаунта"
            />
            <ListItemSecondaryAction>
              <Switch
                edge="end"
                inputProps={{ 'aria-labelledby': 'switch-2fa' }}
              />
            </ListItemSecondaryAction>
          </ListItem>
          
          <ListItem>
            <ListItemIcon>
              <VisibilityIcon />
            </ListItemIcon>
            <ListItemText 
              primary="Видимость профиля" 
              secondary="Управление доступностью вашего профиля"
            />
            <ListItemSecondaryAction>
              <Switch
                edge="end"
                defaultChecked
                inputProps={{ 'aria-labelledby': 'switch-profile-visibility' }}
              />
            </ListItemSecondaryAction>
          </ListItem>
        </List>
      </Paper>
    </Container>
  );
};

export default Settings; 