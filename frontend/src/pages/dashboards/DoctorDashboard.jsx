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
  Tooltip,
  IconButton
} from '@mui/material';
import { dashboardService } from '../../services';
import DocAndRegAppointmentService from '../../services/for_appointments/DoctorAndRegister';
import EventIcon from '@mui/icons-material/Event';
import LabIcon from '@mui/icons-material/Science';
import RefreshIcon from '@mui/icons-material/Refresh';
import useInterval from '../../hooks/useInterval';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { useNavigate } from 'react-router-dom';

/**
 * Дашборд для врачей
 */
export const DoctorDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [errorAppointments, setErrorAppointments] = useState(null);
  const [pendingToday, setPendingToday] = useState(null);
  const [completedToday, setCompletedToday] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [errorStats, setErrorStats] = useState(null);
  const navigate = useNavigate();

  // Функция для загрузки данных врача
  const fetchDoctorStats = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      else setRefreshing(true);
      
      setError(null);
      
      const doctorStats = await dashboardService.getDoctorStats();
      console.log('Получены данные от API:', doctorStats);
      
      setStats(doctorStats);
    } catch (err) {
      console.error('Ошибка загрузки данных врача:', err);
      // Проверяем, является ли ошибка 403 ошибкой доступа
      if (err.response && err.response.status === 403) {
        setError('У вас нет прав для просмотра статистики врача.');
      } else {
        setError('Не удалось загрузить данные врача. Пожалуйста, попробуйте позже.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  
  // Загрузка данных при монтировании компонента
  useEffect(() => {
    fetchDoctorStats();
  }, [fetchDoctorStats]);

  // Обновление данных каждые 3 минуты
  useInterval(() => {
    fetchDoctorStats(false);
  }, 180000); // 3 минуты = 180000 мс

  // Функция для ручного обновления данных
  const handleRefresh = () => {
    fetchDoctorStats(false);
  };

  // Загрузка ближайших приёмов на сегодня
  const fetchUpcomingAppointments = useCallback(async () => {
    setLoadingAppointments(true);
    setErrorAppointments(null);
    try {
      const data = await dashboardService.getTodayAppointments(5);
      console.log('Получены данные о сегодняшних приёмах:', data);
      
      setUpcomingAppointments(data.results || data);
    } catch (err) {
      console.error('Ошибка получения сегодняшних приёмов:', err);
      setErrorAppointments('Не удалось загрузить ближайшие приёмы.');
    } finally {
      setLoadingAppointments(false);
    }
  }, []);

  // Загружаем приёмы при монтировании
  useEffect(() => {
    fetchUpcomingAppointments();
  }, [fetchUpcomingAppointments]);

  // Загрузка статистики по ожидающим и завершённым приёмам на сегодня
  useEffect(() => {
    const fetchStats = async () => {
      setLoadingStats(true);
      setErrorStats(null);
      try {
        const today = new Date().toISOString().slice(0, 10);
        // Ожидающие (scheduled, время > сейчас)
        const now = new Date().toISOString();
        const pendingResp = await DocAndRegAppointmentService.getAllAppointments({
          status: 'scheduled',
          date: today,
          appointment_time__gt: now,
        });
        setPendingToday(pendingResp.count ?? (pendingResp.results ? pendingResp.results.length : Array.isArray(pendingResp) ? pendingResp.length : 0));
        // Завершённые (attended)
        const completedResp = await DocAndRegAppointmentService.getAllAppointments({
          status: 'attended',
          date: today,
        });
        setCompletedToday(completedResp.count ?? (completedResp.results ? completedResp.results.length : Array.isArray(completedResp) ? completedResp.length : 0));
      } catch (e) {
        setErrorStats('Не удалось загрузить статистику по приёмам.');
      } finally {
        setLoadingStats(false);
      }
    };
    fetchStats();
  }, []);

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
        <Grid item xs={12} sm={6} md={3} lg={3}>
          <Card>
            <CardHeader 
              title="Приемы сегодня" 
              avatar={<EventIcon color="primary" />}
            />
            <CardContent>
              <Typography variant="h3" align="center" color="primary">
                {stats.appointments_today !== undefined ? stats.appointments_today : 0}
              </Typography>
              <Typography variant="body2" align="center">
                Запланировано на сегодня
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3} lg={3}>
          <Card>
            <CardHeader 
              title="Приемы за неделю" 
              avatar={<EventIcon color="secondary" />}
            />
            <CardContent>
              <Typography variant="h3" align="center" color="secondary">
                {stats.appointments_week !== undefined ? stats.appointments_week : 0}
              </Typography>
              <Typography variant="body2" align="center">
                Всего записей на этой неделе
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3} lg={3}>
          <Card>
            <CardHeader 
              title="Готово анализов" 
              avatar={<LabIcon color="success" />}
            />
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                <Box textAlign="center">
                  <Typography variant="h4" color="success.main">
                    {stats.ready_lab_results_today !== undefined ? stats.ready_lab_results_today : 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Сегодня
                  </Typography>
                </Box>
                <Divider orientation="vertical" flexItem sx={{ mx: 2 }} />
                <Box textAlign="center">
                  <Typography variant="h4" color="success.main">
                    {stats.ready_lab_results_yesterday !== undefined ? stats.ready_lab_results_yesterday : 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Вчера
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3} lg={3}>
          <Card>
            <CardHeader title="Завершённые приёмы" avatar={<EventIcon color="success" />} />
            <CardContent>
              {loadingStats ? (
                <Skeleton variant="text" width="100%" height={60} />
              ) : errorStats ? (
                <Alert severity="error">{errorStats}</Alert>
              ) : (
                <Typography variant="h3" align="center" color="success.main">
                  {completedToday ?? 0}
                </Typography>
              )}
              <Typography variant="body2" align="center">
                Завершено сегодня
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={12} lg={12}>
          <Card>
            <CardHeader 
              title={
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <span>Ближайшие приёмы</span>
                  <Tooltip title="Отображаются только 5 ближайших приёмов" arrow>
                    <IconButton size="small" sx={{ ml: 1, p: 0.5 }}>
                      <InfoOutlinedIcon fontSize="small" color="action" />
                    </IconButton>
                  </Tooltip>
                </Box>
              }
            />
            <CardContent>
              {loadingAppointments ? (
                <Skeleton variant="rectangular" width="100%" height={80} />
              ) : errorAppointments ? (
                <Alert severity="error">{errorAppointments}</Alert>
              ) : upcomingAppointments.length === 0 ? (
                <Typography align="center" color="textSecondary">Нет ближайших приёмов</Typography>
              ) : (
                <Box sx={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th style={{ padding: 8, borderBottom: '1px solid #eee', textAlign: 'left' }}>Пациент</th>
                        <th style={{ padding: 8, borderBottom: '1px solid #eee', textAlign: 'left' }}>Дата</th>
                        <th style={{ padding: 8, borderBottom: '1px solid #eee', textAlign: 'left' }}>Тип приёма</th>
                        <th style={{ padding: 8, borderBottom: '1px solid #eee', textAlign: 'left' }}>Причина</th>
                      </tr>
                    </thead>
                    <tbody>
                      {upcomingAppointments.map((appointment, idx) => (
                        <tr key={appointment.appointment_id || idx}>
                          <td style={{ padding: 8, borderBottom: '1px solid #f5f5f5' }}>
                            {appointment.patient_name || `${appointment.patient?.last_name || ''} ${appointment.patient?.first_name || ''}`.trim() || '—'}
                          </td>
                          <td style={{ padding: 8, borderBottom: '1px solid #f5f5f5' }}>
                            {appointment.appointment_time ? new Date(appointment.appointment_time).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                          </td>
                          <td style={{ padding: 8, borderBottom: '1px solid #f5f5f5' }}>
                            {appointment.appointment_type_name || appointment.appointment_type?.name || '—'}
                          </td>
                          <td style={{ padding: 8, borderBottom: '1px solid #f5f5f5' }}>
                            {appointment.reason || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}; 