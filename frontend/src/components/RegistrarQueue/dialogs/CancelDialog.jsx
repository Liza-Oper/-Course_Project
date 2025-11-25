import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Box
} from '@mui/material';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

const CancelDialog = ({ 
  open, 
  appointment = null, 
  onClose, 
  onSubmit 
}) => {
  const [cancelReason, setCancelReason] = useState('');

  const handleSubmit = () => {
    onSubmit(appointment?.appointment_id, cancelReason);
    setCancelReason('');
  };

  // Сбрасываем значение при закрытии
  const handleClose = () => {
    setCancelReason('');
    onClose();
  };

  if (!appointment) return null;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Отмена записи</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1 }}>
          <Typography variant="subtitle1" gutterBottom>
            Вы действительно хотите отменить запись?
          </Typography>
          <Box sx={{ my: 2 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Пациент: {appointment.patient_last_name} {appointment.patient_first_name} {appointment.patient_patronymic || ''}
            </Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Дата и время: {format(new Date(appointment.appointment_time), 'dd.MM.yyyy HH:mm', { locale: ru })}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Врач: {appointment.doctor_last_name} {appointment.doctor_first_name} {appointment.doctor_patronymic || ''}
            </Typography>
          </Box>
          <TextField
            label="Причина отмены"
            fullWidth
            multiline
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            margin="normal"
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Отмена</Button>
        <Button 
          onClick={handleSubmit} 
          variant="contained" 
          color="error"
          disabled={!cancelReason.trim()}
        >
          Отменить запись
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CancelDialog; 