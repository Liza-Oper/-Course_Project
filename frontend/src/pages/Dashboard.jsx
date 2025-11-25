import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { 
  Container, 
  Grid, 
  Typography, 
  Box, 
  Alert, 
  Button,
  CircularProgress,
  IconButton,
  Tooltip,
  Skeleton,
  Card,
  CardContent,
  CardHeader,
  Snackbar
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import RefreshIcon from '@mui/icons-material/Refresh';
import { DoctorDashboard } from './dashboards/DoctorDashboard';
import { PatientDashboard } from './dashboards/PatientDashboard';
import { RegistrarDashboard } from './dashboards/RegistrarDashboard';
import { LabStaffDashboard } from './dashboards/LabStaffDashboard';
import { dashboardService } from '../services';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import axios from 'axios';

/**
 * Компонент Дашборда - главная страница после авторизации
 * Делегирует отображение специализированным компонентам в зависимости от роли пользователя
 */
const Dashboard = () => {
  const { currentUser, isDoctor, isPatient, isRegistrar, isLabStaff, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });
  const { addNotification } = useApp();

  // Мемоизируем роль пользователя - она изменится только при смене пользователя
  const role = useMemo(() => 
    isDoctor()   ? 'doctor'   :
    isPatient()  ? 'patient'  :
    isRegistrar()? 'registrar':
    isLabStaff() ? 'lab_staff': 'other',
  [currentUser]);

  // Объединенная функция для обновления данных дашборда
  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      setSnackbar({
        open: true,
        message: 'Обновление данных...',
        severity: 'info'
      });
      
      // Для регистраторов сначала обновляем материализованное представление, 
      // а затем получаем обновленные данные
      if (isRegistrar()) {
        await dashboardService.refreshStatistics();
      }
      
      // Загружаем актуальные данные
      await dashboardService.getDashboardStats();
      
      setSnackbar({
        open: true,
        message: 'Данные успешно обновлены',
        severity: 'success'
      });
    } catch (err) {
      console.error('Ошибка обновления данных:', err);
      setSnackbar({
        open: true,
        message: 'Не удалось обновить данные',
        severity: 'error'
      });
    } finally {
      setRefreshing(false);
    }
  };

  // Загрузка данных при монтировании компонента или изменении роли
  useEffect(() => {
    // Эмулируем загрузку для непрерывного UI
    setTimeout(() => {
      setLoading(false);
    }, 500);
  }, []);

  // Закрытие уведомления
  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  // Отображение состояния загрузки
  if (loading) {
    return (
      <Container maxWidth="lg">
        <Box mb={4}>
          <Typography variant="h4" component="h1" gutterBottom>
            Дашборд
          </Typography>
          <Typography variant="subtitle1" color="textSecondary">
            Загрузка данных...
          </Typography>
        </Box>
        <Grid container spacing={3}>
          {[1, 2, 3, 4].map((item) => (
            <Grid item xs={12} md={6} lg={4} key={item}>
              <Card>
                <CardHeader
                  title={<Skeleton width="60%" />}
                />
                <CardContent>
                  <Skeleton variant="rectangular" width="100%" height={120} />
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    );
  }

  // Отображение ошибки
  if (error) {
    return (
      <Container maxWidth="lg">
        <Box mb={4}>
          <Typography variant="h4" component="h1" gutterBottom>
            Дашборд
          </Typography>
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
            <Button 
              variant="outlined" 
              size="small" 
              sx={{ ml: 2 }} 
              onClick={() => setError(null)}
            >
              Попробовать снова
            </Button>
          </Alert>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box mb={4} display="flex" justifyContent="space-between" alignItems="center">
        <Box>
          <Typography variant="h4" component="h1" gutterBottom>
            Дашборд
          </Typography>
          <Typography variant="subtitle1" color="textSecondary">
            Добро пожаловать, {currentUser?.first_name} {currentUser?.last_name}!
          </Typography>
        </Box>
        
        <Tooltip title="Обновить данные">
          <IconButton onClick={handleRefresh} disabled={refreshing}>
            {refreshing ? <CircularProgress size={24} /> : <RefreshIcon />}
          </IconButton>
        </Tooltip>
      </Box>

      {/* Показываем соответствующий дашборд в зависимости от роли */}
      {role === 'doctor' && <DoctorDashboard />}
      {role === 'patient' && <PatientDashboard />}
      {(role === 'registrar' || role === 'admin') && <RegistrarDashboard />}
      {role === 'lab_staff' && <LabStaffDashboard />}
      
      {!['doctor', 'patient', 'registrar', 'admin', 'lab_staff'].includes(role) && (
        <Box textAlign="center" mt={4}>
          <Typography variant="h6" gutterBottom>
            Статистика не доступна для вашей роли
          </Typography>
          <Typography variant="body1" color="textSecondary">
            Пожалуйста, обратитесь к администратору системы
          </Typography>
        </Box>
      )}

      {/* Уведомление об обновлении данных */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        message={snackbar.message}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity} 
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default Dashboard; 