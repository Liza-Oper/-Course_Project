import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Card, CardContent, Button, CircularProgress, Alert, Grid, Chip
} from '@mui/material';
import { format, isSameDay } from 'date-fns';
import { ru } from 'date-fns/locale';
import DocAndRegAppointmentService from '../../services/for_appointments/DoctorAndRegister';

const PatientVisitList = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAppointments = async () => {
      setLoading(true);
      try {
        // Получаем только активные приёмы (ожидающие и запланированные)
        const data = await DocAndRegAppointmentService.getAllAppointments({ status: 'scheduled' });
        setAppointments(Array.isArray(data) ? data : (data.results || []));
        setError(null);
      } catch (err) {
        setError('Не удалось загрузить список приёмов');
      } finally {
        setLoading(false);
      }
    };
    fetchAppointments();
  }, []);

  // Сортируем по дате и времени по возрастанию
  const sortedAppointments = [...appointments].sort((a, b) => new Date(a.appointment_time) - new Date(b.appointment_time));

  if (loading) {
    return <Box display="flex" justifyContent="center" alignItems="center" height="60vh"><CircularProgress /></Box>;
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Приём пациента</Typography>
      <Grid container spacing={3}>
        {sortedAppointments.length === 0 ? (
          <Grid item xs={12}>
            <Paper sx={{ p: 3, textAlign: 'center' }}>
              Нет активных приёмов
            </Paper>
          </Grid>
        ) : sortedAppointments.map(app => {
          const isToday = isSameDay(new Date(app.appointment_time), new Date());
          return (
            <Grid item xs={12} sm={6} md={4} key={app.appointment_id}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    {app.patient_last_name} {app.patient_first_name}
                  </Typography>
                  <Typography color="text.secondary" gutterBottom>
                    Тип приёма: <strong>{app.appointment_type_name || '—'}</strong>
                  </Typography>
                  <Typography color="text.secondary" gutterBottom>
                    Дата и время: <strong>{format(new Date(app.appointment_time), 'dd.MM.yyyy HH:mm', { locale: ru })}</strong>
                  </Typography>
                  <Box mt={1} mb={2}>
                    <Chip label={app.status === 'scheduled' ? 'Запланирован' : app.status} color="primary" size="small" />
                  </Box>
                  <Button 
                    variant="contained" 
                    color="primary" 
                    fullWidth 
                    onClick={() => navigate(`/patient-visit/${app.appointment_id}`)}
                    disabled={!isToday}
                  >
                    Начать приём
                  </Button>
                  {!isToday && (
                    <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                      Кнопка будет доступна только в день приёма
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
};

export default PatientVisitList; 