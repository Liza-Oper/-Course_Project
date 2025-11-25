import React, { useState } from 'react';
import { 
  Box, Typography, TextField, Button, MenuItem, FormControl, InputLabel, Select, Grid, Paper, FormHelperText, Alert, CircularProgress, InputAdornment 
} from '@mui/material';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ru } from 'date-fns/locale';
import SaveIcon from '@mui/icons-material/Save';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';

const genderOptions = [
  { value: 'male', label: 'Мужской' },
  { value: 'female', label: 'Женский' },
];

const defaultFormData = {
  first_name: '',
  last_name: '',
  patronymic: '',
  phone: '',
  gender: '',
  birth_date: null,
  address: '',
};

export default function UnregisteredPatientForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [existingPatient, setExistingPatient] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [formData, setFormData] = useState(defaultFormData);
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();

  // Поиск пациента по ФИО
  const searchPatientByFio = async () => {
    if (!formData.last_name || !formData.first_name) {
      setError('Введите фамилию и имя для поиска');
      return;
    }
    setSearchLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        last_name: formData.last_name.trim(),
        first_name: formData.first_name.trim(),
      });
      if (formData.patronymic) params.append('patronymic', formData.patronymic.trim());
      const response = await api.get(`api/accounts/unregistered-patients/search/?${params.toString()}`);
      if (response.data.length > 0) {
        const patient = response.data[0];
        setExistingPatient(patient);
        setFormData({
          ...formData,
          first_name: patient.first_name,
          last_name: patient.last_name,
          patronymic: patient.patronymic || '',
          phone: patient.phone ? patient.phone.replace(/^\+992/, '') : '',
          gender: patient.gender,
          birth_date: patient.birth_date ? new Date(patient.birth_date) : null,
          address: patient.address || '',
        });
      } else {
        setExistingPatient(null);
        setError('Пациент с такими ФИО не найден');
        setTimeout(() => {
          setError(null);
        }, 3000);
      }
    } catch (err) {
      setError('Ошибка при поиске пациента: ' + (err.response?.data?.detail || err.message));
    } finally {
      setSearchLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData({
      ...formData,
      [name]: value,
    });
    if (errors[name]) {
      setErrors({ ...errors, [name]: null });
    }
  };

  const handleDateChange = (name, date) => {
    setFormData({ ...formData, [name]: date });
    if (errors[name]) {
      setErrors({ ...errors, [name]: null });
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.first_name) newErrors.first_name = 'Имя обязательно';
    if (!formData.last_name) newErrors.last_name = 'Фамилия обязательна';
    if (!formData.phone) newErrors.phone = 'Телефон обязателен';
    if (!formData.gender) newErrors.gender = 'Пол обязателен';
    if (!formData.birth_date) newErrors.birth_date = 'Дата рождения обязательна';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Сохранить или выбрать пациента и перейти к записи на приём
  const handleGoToAppointment = async (event) => {
    event.preventDefault();
    if (!validateForm()) return;
    setLoading(true);
    setError(null);
    try {
      let patient = existingPatient;
      // Если пациента нет в системе, создаем нового
      if (!patient) {
        const patientData = {
          first_name: formData.first_name,
          last_name: formData.last_name,
          patronymic: formData.patronymic,
          phone: formData.phone.startsWith('+992') ? formData.phone : `+992${formData.phone}`,
          gender: formData.gender,
          birth_date: formData.birth_date.toISOString().split('T')[0],
          address: formData.address,
        };
        const patientResponse = await api.post('api/accounts/unregistered-patients/', patientData);
        patient = patientResponse.data;
      }
      // Переход на страницу записи на приём с передачей данных пациента
      navigate('/registrar-appointment', {
        state: {
          selectedPatient: { ...patient, isUnregistered: true },
        },
      });
    } catch (err) {
      setError('Ошибка при сохранении пациента: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: 4, width: '100%', maxWidth: 800, mx: 'auto' }}>
      <Typography variant="h5" component="h1" gutterBottom align="center">
        Данные незарегистрированного пациента
      </Typography>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
      )}
      <form onSubmit={handleGoToAppointment}>
        <Grid container spacing={2} mb={3}>
          <Grid item xs={12}>
            <Typography variant="subtitle1">Поиск пациента по ФИО</Typography>
            <Box display="flex" alignItems="center" gap={2}>
              <TextField
                required
                label="Фамилия"
                name="last_name"
                value={formData.last_name || ''}
                onChange={handleChange}
                sx={{ minWidth: 120 }}
              />
              <TextField
                required
                label="Имя"
                name="first_name"
                value={formData.first_name || ''}
                onChange={handleChange}
                sx={{ minWidth: 120 }}
              />
              <TextField
                label="Отчество"
                name="patronymic"
                value={formData.patronymic || ''}
                onChange={handleChange}
                sx={{ minWidth: 120 }}
              />
              <Button 
                variant="contained" 
                onClick={searchPatientByFio}
                disabled={searchLoading}
              >
                {searchLoading ? <CircularProgress size={24} /> : 'Найти по ФИО'}
              </Button>
            </Box>
            {existingPatient && (
              <Alert severity="info" sx={{ mt: 1 }}>
                Пациент найден: {existingPatient.last_name} {existingPatient.first_name} {existingPatient.patronymic || ''}
              </Alert>
            )}
          </Grid>
        </Grid>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField
              required
              fullWidth
              label="Фамилия"
              name="last_name"
              value={formData.last_name || ''}
              onChange={handleChange}
              error={!!errors.last_name}
              helperText={errors.last_name}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              required
              fullWidth
              label="Имя"
              name="first_name"
              value={formData.first_name || ''}
              onChange={handleChange}
              error={!!errors.first_name}
              helperText={errors.first_name}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Отчество"
              name="patronymic"
              value={formData.patronymic || ''}
              onChange={handleChange}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              required
              fullWidth
              label="Телефон"
              name="phone"
              placeholder="(___) __-__-__"
              value={formData.phone || ''}
              onChange={handleChange}
              error={!!errors.phone}
              helperText={errors.phone}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">+992</InputAdornment>
                ),
                inputMode: 'tel',
                maxLength: 9,
              }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth required error={!!errors.gender}>
              <InputLabel>Пол</InputLabel>
              <Select
                name="gender"
                value={formData.gender || ''}
                onChange={handleChange}
                label="Пол"
              >
                {genderOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
              {errors.gender && <FormHelperText>{errors.gender}</FormHelperText>}
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6}>
            <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ru}>
              <DatePicker
                label="Дата рождения *"
                value={formData.birth_date}
                onChange={(date) => handleDateChange('birth_date', date)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    fullWidth
                    error={!!errors.birth_date}
                    helperText={errors.birth_date}
                  />
                )}
              />
            </LocalizationProvider>
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Адрес проживания"
              name="address"
              value={formData.address || ''}
              onChange={handleChange}
              multiline
              rows={2}
            />
          </Grid>
        </Grid>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 4 }}>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            endIcon={<ArrowForwardIcon />}
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Записать на приём'}
          </Button>
        </Box>
      </form>
    </Paper>
  );
} 