import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Grid,
  Divider
} from '@mui/material';
import { formatDateTime } from '../../../utils/date';
import { extractBirthDate } from '../../../utils/patient';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

// Функция для получения текстового представления статуса записи
const getAppointmentStatus = (status) => {
  switch (status) {
    case 'scheduled': return 'Подтвержден';
    case 'attended': return 'Завершен';
    case 'cancelled': return 'Отменен';
    case 'pending': return 'Ожидает подтверждения';
    default: return status;
  }
};

const DetailsDialog = ({
  open,
  appointment = null,
  getDoctorInfo,
  onClose
}) => {
  if (!appointment) return null;

  // Получаем информацию о враче для отображения
  const { name: doctorName, specialty: doctorSpecialty, department: doctorDepartment } = getDoctorInfo(appointment);

  // Форматируем дату рождения пациента
  const formatBirthDate = () => {
    const birthDateStr = extractBirthDate(appointment);
    
    if (!birthDateStr) {
      return '—';
    }
    
    try {
      // Пробуем разные форматы даты
      let dateObj;
      const dateStr = String(birthDateStr).trim();
      
      if (dateStr.match(/^\d{4}-\d{2}-\d{2}T/)) {
        // ISO-формат с временем
        dateObj = new Date(dateStr);
      } else if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
        // ISO-формат без времени
        dateObj = new Date(dateStr);
      } else if (dateStr.match(/^\d{2}\.\d{2}\.\d{4}$/)) {
        // Формат DD.MM.YYYY
        const parts = dateStr.split('.');
        dateObj = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
      } else {
        // Пробуем как обычную дату
        dateObj = new Date(dateStr);
      }
      
      if (isNaN(dateObj.getTime())) {
        return dateStr; // Возвращаем строку как есть, если не удалось распознать
      }
      
      return format(dateObj, 'dd.MM.yyyy', { locale: ru });
    } catch (error) {
      return birthDateStr; // Возвращаем строку как есть в случае ошибки
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Подробная информация о записи</DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 1 }}>
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle1" fontWeight="bold">Информация о пациенте</Typography>
            <Typography variant="body1">
              ФИО: {appointment.patient_last_name} {appointment.patient_first_name} {appointment.patient_patronymic || ''}
            </Typography>
            <Typography variant="body1">
              Дата рождения: {formatBirthDate()}
            </Typography>
            {appointment.patient_phone && (
              <Typography variant="body1">
                Телефон: {appointment.patient_phone}
              </Typography>
            )}
            {appointment.patient_email && (
              <Typography variant="body1">
                Email: {appointment.patient_email}
              </Typography>
            )}
          </Grid>
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle1" fontWeight="bold">Информация о враче</Typography>
            <Typography variant="body1">
              ФИО: {doctorName}
            </Typography>
            <Typography variant="body1">
              Специальность: {doctorSpecialty}
            </Typography>
            <Typography variant="body1">
              Департамент: {doctorDepartment}
            </Typography>
          </Grid>
          <Grid item xs={12}>
            <Divider sx={{ my: 1 }} />
            <Typography variant="subtitle1" fontWeight="bold">Информация о приеме</Typography>
            <Typography variant="body1">
              Дата и время: {formatDateTime(appointment.appointment_time)}
            </Typography>
            <Typography variant="body1">
              Тип приема: {appointment.appointment_type_name || 'Не указан'}
            </Typography>
            <Typography variant="body1">
              Статус: {getAppointmentStatus(appointment.status)}
            </Typography>
            {appointment.reason && (
              <Typography variant="body1">
                Причина обращения: {appointment.reason}
              </Typography>
            )}
            {appointment.cancellation_reason && (
              <Typography variant="body1" color="error">
                Причина отмены: {appointment.cancellation_reason}
              </Typography>
            )}
            {appointment.doctor_notes && (
              <>
                <Typography variant="subtitle1" fontWeight="bold" sx={{ mt: 2 }}>Заметки врача</Typography>
                <Typography variant="body1">
                  {appointment.doctor_notes}
                </Typography>
              </>
            )}
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="primary">
          Закрыть
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DetailsDialog; 