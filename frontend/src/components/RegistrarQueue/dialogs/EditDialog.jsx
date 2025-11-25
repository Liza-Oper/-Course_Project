import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Alert,
  TextField,
  CircularProgress
} from '@mui/material';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ru } from 'date-fns/locale';
import { format } from 'date-fns';
import { useAvailableSlots } from '../../../hooks/useAppointments';

const EditDialog = ({
  open,
  appointment = null,
  doctors = [],
  getSpecialtyByDoctorId,
  getDoctorsBySpecialty,
  getDoctorInfo,
  onClose,
  onSubmit
}) => {
  const [editDoctor, setEditDoctor] = useState(null);
  const [newDate, setNewDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [originalSpecialty, setOriginalSpecialty] = useState('');

  // Используем хук для получения доступных слотов
  const { 
    availableSlots, 
    loading: slotsLoading 
  } = useAvailableSlots(editDoctor, newDate);

  // При открытии диалога - инициализация начальных значений
  useEffect(() => {
    if (open && appointment) {
      const doctorId = appointment.doctor_id || appointment.doctor;
      setEditDoctor(doctorId);
      setNewDate(new Date(appointment.appointment_time));
      setSelectedSlot(null);
      
      // Определяем исходную специальность
      const specialty = getSpecialtyByDoctorId(doctorId);
      setOriginalSpecialty(specialty);
    }
  }, [open, appointment, getSpecialtyByDoctorId]);

  // Обработчик изменения врача
  const handleDoctorChange = (event) => {
    setEditDoctor(event.target.value);
    setSelectedSlot(null);
  };

  // Обработчик изменения даты
  const handleDateChange = (date) => {
    setNewDate(date);
    setSelectedSlot(null);
  };

  // Выбор слота для переноса
  const handleSlotSelect = (slot) => {
    setSelectedSlot(slot);
  };

  const handleSubmit = () => {
    if (!appointment || !selectedSlot || !editDoctor) return;
    
    onSubmit(appointment.appointment_id, {
      doctor_id: editDoctor,
      appointment_time: selectedSlot.fullDateTime
    });
  };

  if (!appointment) return null;

  // Получаем информацию о враче для отображения
  const { name: doctorName, specialty: doctorSpecialty } = getDoctorInfo(appointment);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Редактировать приём</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 1 }}>
          <Typography variant="subtitle1" gutterBottom>
            Выберите врача, дату и время для приёма
          </Typography>
          <Box sx={{ my: 2 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Пациент: {appointment.patient_last_name} {appointment.patient_first_name} {appointment.patient_patronymic || ''}
            </Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Текущий врач: {doctorName}
            </Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Специальность: {doctorSpecialty}
            </Typography>
          </Box>
          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel id="edit-doctor-label">Врач</InputLabel>
            <Select
              labelId="edit-doctor-label"
              value={editDoctor || ''}
              label="Врач"
              onChange={handleDoctorChange}
            >
              {(originalSpecialty ? getDoctorsBySpecialty(originalSpecialty) : doctors)
                .map(doc => (
                  <MenuItem
                    key={doc.doctor_id || doc.user_id}
                    value={doc.doctor_id || doc.user_id}
                  >
                    {doc.full_name ?? `${doc.last_name} ${doc.first_name}`.trim()}&nbsp;({doc.specialization_name ?? '—'})
                  </MenuItem>
                ))}
            </Select>
          </FormControl>
          <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ru}>
            <DatePicker
              label="Новая дата"
              value={newDate}
              onChange={handleDateChange}
              renderInput={(params) => <TextField {...params} fullWidth sx={{ mb: 3 }} />}
              disablePast
            />
          </LocalizationProvider>
          {slotsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
              <CircularProgress size={24} />
            </Box>
          ) : availableSlots.length === 0 ? (
            <Alert severity="info" sx={{ mt: 2 }}>
              Нет доступных слотов для выбранной даты и врача. Пожалуйста, выберите другую дату или врача.
            </Alert>
          ) : (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle1" gutterBottom>
                Доступные слоты:
              </Typography>
              <Grid container spacing={1}>
                {availableSlots.map((slot, index) => (
                  <Grid item xs={4} sm={3} md={2} key={slot.fullDateTime || index}>
                    <Button
                      variant={selectedSlot === slot ? "contained" : "outlined"}
                      color="primary"
                      fullWidth
                      onClick={() => handleSlotSelect(slot)}
                    >
                      {slot.start}
                    </Button>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Отмена</Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          color="primary"
          disabled={!selectedSlot || !editDoctor}
        >
          Сохранить изменения
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default EditDialog; 