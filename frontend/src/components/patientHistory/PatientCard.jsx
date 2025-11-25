import React from 'react';
import { Card, CardContent, Typography, Grid } from '@mui/material';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

const PatientCard = ({ patientData, recordId }) => {
  if (!patientData) return null;
  return (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant="h6" gutterBottom>Карточка пациента</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <Typography variant="body1"><strong>ФИО:</strong> {patientData.last_name} {patientData.first_name} {patientData.patronymic || ''}</Typography>
            <Typography variant="body1"><strong>Дата рождения:</strong> {patientData.birth_date ? format(new Date(patientData.birth_date), 'dd.MM.yyyy', { locale: ru }) : '—'}</Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="body1"><strong>Телефон:</strong> {patientData.phone || '—'}</Typography>
            <Typography variant="body1"><strong>Email:</strong> {patientData.email || '—'}</Typography>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography variant="body1"><strong>Адрес:</strong> {patientData.address || '—'}</Typography>
            <Typography variant="body1"><strong>№Мед.карты:</strong> {recordId?.substring(0, 8) || '—'}</Typography>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
};

export default PatientCard; 