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
  Skeleton
} from '@mui/material';
import { dashboardService } from '../../services';
import SummarizeIcon from '@mui/icons-material/Summarize';
import EventIcon from '@mui/icons-material/Event';
import LabIcon from '@mui/icons-material/Science';
import useInterval from '../../hooks/useInterval';
import { useNavigate } from 'react-router-dom';

/**
 * Дашборд для пациентов
 */
export const PatientDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Функция для загрузки данных, которую можно вызывать повторно
  const fetchPatientStats = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      else setRefreshing(true);
      
      setError(null);
      
      const patientStats = await dashboardService.getPatientStats();
      setStats(patientStats);
    } catch (err) {
      console.error('Ошибка загрузки данных пациента:', err);
      setError('Не удалось загрузить данные. Пожалуйста, попробуйте позже.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  
  // Загрузка данных при монтировании компонента
  useEffect(() => {
    fetchPatientStats();
  }, [fetchPatientStats]);

  // Обновление данных каждые 5 минут
  useInterval(() => {
    fetchPatientStats(false);
  }, 300000); // 5 минут = 300000 мс

  // Функция для ручного обновления данных
  const handleRefresh = () => {
    fetchPatientStats(false);
  };

  // Навигация к странице с результатами анализов
  const handleLabResultsClick = () => {
    navigate('/lab-results');
  };

  // Отображение состояния загрузки (скелетон)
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

  // Отображение ошибки
  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        {error}
        <Button 
          variant="outlined" 
          size="small" 
          sx={{ ml: 2 }} 
          onClick={handleRefresh}
        >
          Попробовать снова
        </Button>
      </Alert>
    );
  }

  if (!stats) return null;
  
  return (
    <Grid container spacing={3}>
      <Grid item xs={12} md={6} lg={4}>
        <Card>
          <CardHeader 
            title="Ближайший прием" 
            avatar={<EventIcon color="primary" />}
          />
          <CardContent>
            <Typography variant="h6" align="center" color="primary">
              {stats.next_appointment?.doctor_name || 'Нет запланированных приемов'}
            </Typography>
            <Typography variant="body2" align="center">
              {stats.next_appointment?.appointment_time
                ? new Date(stats.next_appointment.appointment_time).toLocaleString('ru-RU', {
                    day: 'numeric',
                    month: 'long',
                    hour: '2-digit',
                    minute: '2-digit'
                  })
                : 'Нет запланированных приемов'}
            </Typography>
            <Box mt={2} display="flex" justifyContent="center">
              <Button variant="outlined" color="primary" size="small" onClick={() => navigate('/appointments')}>
                Записаться на прием
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Grid>
      
      <Grid item xs={12} md={6} lg={4}>
        <Card>
          <CardHeader 
            title="Результаты анализов" 
            avatar={<LabIcon color="info" />}
          />
          <CardContent>
            <Typography variant="h3" align="center" color="info.main">
              {stats.new_lab_results || 0}
            </Typography>
            <Typography variant="body2" align="center">
              Новых результатов
            </Typography>
            <Box mt={2} display="flex" justifyContent="center">
              <Button variant="outlined" color="info" size="small" onClick={handleLabResultsClick}>
                Просмотреть результаты
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Grid>
      
      <Grid item xs={12} md={6} lg={4}>
        <Card>
          <CardHeader 
            title="История приемов" 
            avatar={<SummarizeIcon color="secondary" />}
          />
          <CardContent>
            <Typography variant="h3" align="center" color="secondary.main">
              {stats.total_appointments || 0}
            </Typography>
            <Typography variant="body2" align="center">
              Всего посещений
            </Typography>
            <Box mt={2} display="flex" justifyContent="center">
              <Button variant="outlined" color="secondary" size="small" onClick={() => navigate('/appointments/history')}>
                История посещений
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}; 