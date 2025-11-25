import React, { useState, useEffect, useCallback } from 'react';
import { 
  Grid, 
  Typography, 
  Card, 
  CardContent, 
  CardHeader, 
  Box, 
  Button,
  CircularProgress,
  Alert,
  Skeleton,
  Snackbar
} from '@mui/material';
import { dashboardService } from '../../services';
import SummarizeIcon from '@mui/icons-material/Summarize';
import PeopleIcon from '@mui/icons-material/People';
import EventIcon from '@mui/icons-material/Event';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import useInterval from '../../hooks/useInterval';

/**
 * Дашборд для регистраторов
 */
export const RegistrarDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });

  // Функция для загрузки данных дашборда
  const fetchRegistrarStats = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      else setRefreshing(true);
      
      setError(null);
      
      const dashboardStats = await dashboardService.getDashboardStats();
      setStats(dashboardStats);
    } catch (err) {
      console.error('Ошибка загрузки данных дашборда:', err);
      
      // Проверяем тип ошибки для более точного сообщения
      if (err.response && err.response.status === 403) {
        setError('У вас нет прав для просмотра этой статистики.');
      } else if (err.response && err.response.status === 404) {
        setError('API эндпоинт не найден. Обратитесь к администратору системы.');
      } else {
        setError('Не удалось загрузить данные. Пожалуйста, попробуйте позже.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  
  // Загрузка данных при монтировании компонента
  useEffect(() => {
    fetchRegistrarStats();
  }, [fetchRegistrarStats]);

  // Обновление данных каждые 5 минут
  useInterval(() => {
    fetchRegistrarStats(false);
  }, 300000); // 5 минут = 300000 мс

  // Закрытие уведомления
  const handleCloseSnackbar = (event, reason) => {
    if (reason === 'clickaway') {
      return;
    }
    setSnackbar({ ...snackbar, open: false });
  };

  // Улучшенная индикация загрузки со скелетонами
  if (loading) {
    return (
      <Grid container spacing={3}>
        {[1, 2, 3].map((item) => (
          <Grid item xs={12} md={6} lg={4} key={item}>
            <Card>
              <CardHeader
                avatar={<Skeleton variant="circular" width={40} height={40} />}
                title={<Skeleton width="60%" />}
              />
              <CardContent>
                <Skeleton variant="text" width="100%" height={60} />
                <Skeleton variant="text" width="80%" />
                <Box mt={2} display="flex" justifyContent="center">
                  <Skeleton variant="rectangular" width={150} height={36} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        {error}
      </Alert>
    );
  }

  if (!stats) return null;
  
  return (
    <Box>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6} lg={4}>
          <Card>
            <CardHeader 
              title="Приемы сегодня" 
              avatar={<EventIcon color="primary" />}
            />
            <CardContent>
              <Typography variant="h3" align="center" color="primary">
                {stats.appointments?.today || 0}
              </Typography>
              <Typography variant="body2" align="center">
                Всего записей на сегодня
              </Typography>
              <Box mt={2} display="flex" justifyContent="center">
                <Button variant="outlined" color="primary" size="small" href="/appointments">
                  Управление записями
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={6} lg={4}>
          <Card>
            <CardHeader 
              title="Новые пациенты" 
              avatar={<PeopleIcon color="secondary" />}
            />
            <CardContent>
              <Typography variant="h3" align="center" color="secondary">
                {stats.patients?.new_patients || 0}
              </Typography>
              <Typography variant="body2" align="center">
                Зарегистрировано за неделю
              </Typography>
              <Box mt={2} display="flex" justifyContent="center">
                <Button variant="outlined" color="secondary" size="small" href="/patients">
                  Список пациентов
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={6} lg={4}>
          <Card>
            <CardHeader 
              title="Активные врачи" 
              avatar={<LocalHospitalIcon color="success" />}
            />
            <CardContent>
              <Typography variant="h3" align="center" color="success.main">
                {stats.doctors?.active || 0} / {stats.doctors?.total || 0}
              </Typography>
              <Typography variant="body2" align="center">
                Врачей с приемами сегодня
              </Typography>
              <Box mt={2} display="flex" justifyContent="center">
                <Button variant="outlined" color="success" size="small" href="/doctors">
                  Список врачей
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}; 