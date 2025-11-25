import React from 'react';
import { Card, CardContent, Typography, Grid, Box } from '@mui/material';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

const SummaryCard = ({ appointments = [], selectedDate = new Date() }) => {
  // Считаем статистику
  const totalAppointments = appointments.length;
  const completedAppointments = appointments.filter(app => app.status === 'attended').length;
  const confirmedAppointments = appointments.filter(app => app.status === 'scheduled').length;
  const pendingAppointments = appointments.filter(app => app.status === 'pending').length;

  return (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Итоги на {format(selectedDate, 'dd.MM.yyyy', { locale: ru })}
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'stretch', flexWrap: 'wrap' }}>
              <Box sx={{ flex: 1, minWidth: 120, textAlign: 'center', p: 1 }}>
                <Typography variant="h4">
                  {totalAppointments}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Всего записей
                </Typography>
              </Box>
              <Box sx={{ flex: 1, minWidth: 120, textAlign: 'center', p: 1 }}>
                <Typography variant="h4">
                  {completedAppointments}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Завершено
                </Typography>
              </Box>
              <Box sx={{ flex: 1, minWidth: 120, textAlign: 'center', p: 1 }}>
                <Typography variant="h4">
                  {confirmedAppointments}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Подтверждено
                </Typography>
              </Box>
              <Box sx={{ flex: 1, minWidth: 120, textAlign: 'center', p: 1 }}>
                <Typography variant="h4">
                  {pendingAppointments}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Ожидает подтверждения
                </Typography>
              </Box>
            </Box>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
};

export default SummaryCard; 