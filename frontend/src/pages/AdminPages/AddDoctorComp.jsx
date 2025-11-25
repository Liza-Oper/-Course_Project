import React, { useState, useEffect } from 'react';
import { Modal, Box, Typography, Grid, TextField, FormControl, InputLabel, Select, MenuItem, FormControlLabel, Switch, Button, CircularProgress, Alert } from '@mui/material';
import api from '../../services/api';
import AllAppointmentService from '../../services/for_appointments/All_Roles';

export default function AddDoctorComp({ open, onClose, onSuccess, mode = 'add', doctorData = null }) {
  const isEdit = mode === 'edit';
  const [form, setForm] = useState({
    last_name: '',
    first_name: '',
    patronymic: '',
    email: '',
    phone: '',
    birth_date: '',
    gender: '',
    address: '',
    department_id: '',
    specialization_id: '',
    experience_years: '',
    education: '',
    services: '',
    additional_info: '',
    is_active: true,
    is_available: true,
    password: '',
  });
  const [departments, setDepartments] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [specsByDept, setSpecsByDept] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dictsLoading, setDictsLoading] = useState(false);
  const [error, setError] = useState('');
  const [formErrors, setFormErrors] = useState({
    phone: '',
    password: '',
  });

  // Инициализация формы для редактирования
  useEffect(() => {
    if (isEdit && doctorData) {
      setForm({
        last_name: doctorData.last_name || '',
        first_name: doctorData.first_name || '',
        patronymic: doctorData.patronymic || '',
        email: doctorData.email || '',
        phone: doctorData.phone || '',
        birth_date: doctorData.birth_date || '',
        gender: doctorData.gender || '',
        address: doctorData.address || '',
        department_id: doctorData.department_id || '',
        specialization_id: doctorData.specialization_id || '',
        experience_years: doctorData.experience_years || '',
        education: doctorData.education || '',
        services: doctorData.services || '',
        additional_info: doctorData.additional_info || '',
        is_active: doctorData.is_active !== undefined ? doctorData.is_active : true,
        is_available: doctorData.is_available !== undefined ? doctorData.is_available : true,
        password: '',
      });
    } else if (!isEdit) {
      setForm({
        last_name: '',
        first_name: '',
        patronymic: '',
        email: '',
        phone: '',
        birth_date: '',
        gender: '',
        address: '',
        department_id: '',
        specialization_id: '',
        experience_years: '',
        education: '',
        services: '',
        additional_info: '',
        is_active: true,
        is_available: true,
        password: '',
      });
    }
  }, [isEdit, doctorData, open]);

  // Загрузка справочников
  useEffect(() => {
    const loadDictionaries = async () => {
      setDictsLoading(true);
      try {
        const depts = await AllAppointmentService.getDepartments();
        let deptsArr = Array.isArray(depts) ? depts : depts.results || [];
        setDepartments(deptsArr);
        let specs = await AllAppointmentService.getSpecializations();
        let specsArr = Array.isArray(specs) ? specs : specs.results || [];
        setSpecializations(specsArr);
        if (form.department_id) {
          const specsDept = await AllAppointmentService.getSpecializationsByDepartment(form.department_id);
          setSpecsByDept(Array.isArray(specsDept) ? specsDept : specsDept.results || []);
        } else {
          setSpecsByDept([]);
        }
      } catch (e) {
        // ignore
      } finally {
        setDictsLoading(false);
      }
    };
    loadDictionaries();
  }, [form.department_id, open]);

  // Валидация полей телефона и пароля
  const validateField = (name, value) => {
    let errorMessage = '';
    if (name === 'phone') {
      if (value) {
        const phoneRegex = /^\d{9}$/;
        if (!phoneRegex.test(value)) {
          errorMessage = 'Номер должен содержать 9 цифр';
        }
      }
    }
    if (name === 'password') {
      if (!isEdit || value) { // при редактировании пароль не обязателен
        if (!value) {
          errorMessage = 'Пароль обязателен для заполнения';
        } else if (value.length < 8) {
          errorMessage = 'Пароль должен содержать не менее 8 символов';
        } else if (!/(?=.*[a-z])/.test(value)) {
          errorMessage = 'Пароль должен содержать хотя бы одну строчную букву';
        } else if (!/(?=.*[A-Z])/.test(value)) {
          errorMessage = 'Пароль должен содержать хотя бы одну заглавную букву';
        } else if (!/(?=.*\d)/.test(value)) {
          errorMessage = 'Пароль должен содержать хотя бы одну цифру';
        } else if (!/(?=.*[!@#$%^&*])/.test(value)) {
          errorMessage = 'Пароль должен содержать хотя бы один спецсимвол (!@#$%^&*)';
        }
      }
    }
    return errorMessage;
  };

  // Обработка изменения полей
  const handleFieldChange = (e) => {
    const { name, value, type, checked } = e.target;
    let newValue = value;
    // Для телефона разрешаем только цифры и максимум 9 символов
    if (name === 'phone') {
      newValue = value.replace(/\D/g, '').slice(0, 9);
    }
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : newValue,
      ...(name === 'department_id' ? { specialization_id: '' } : {})
    }));
    // Валидация поля
    if (['phone', 'password'].includes(name)) {
      setFormErrors((prev) => ({
        ...prev,
        [name]: validateField(name, newValue)
      }));
    }
  };

  // Сохранение (добавление или редактирование)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    // Валидация перед отправкой
    const phoneError = validateField('phone', form.phone);
    const passwordError = validateField('password', form.password);
    setFormErrors({ phone: phoneError, password: passwordError });
    if (phoneError || passwordError) {
      setLoading(false);
      return;
    }
    try {
      const payload = { ...form };
      if (payload.phone) payload.phone = '+992' + payload.phone;
      if (payload.department_id) payload.department_id = Number(payload.department_id);
      if (payload.specialization_id) payload.specialization_id = Number(payload.specialization_id);
      if (payload.experience_years) payload.experience_years = Number(payload.experience_years);
      if (!payload.password) delete payload.password;
      Object.keys(payload).forEach(key => {
        if (payload[key] === '' || payload[key] === null) {
          delete payload[key];
        }
      });
      let response;
      if (isEdit && doctorData && doctorData.doctor_id) {
        response = await api.patch(`/api/accounts/doctors/${doctorData.doctor_id}/`, payload);
      } else {
        response = await api.post('/api/accounts/doctors/', payload);
      }
      if (onSuccess) onSuccess(response.data);
      onClose();
    } catch (err) {
      console.error('Validation errors:', err.response?.data);
      setError(err.response?.data?.detail
        || JSON.stringify(err.response?.data)
        || 'Ошибка при сохранении');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose}>
      <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', bgcolor: 'background.paper', p: 4, borderRadius: 2, minWidth: 400, maxWidth: 600, maxHeight: '90vh', overflowY: 'auto' }}>
        <Typography variant="h6" gutterBottom>{isEdit ? 'Редактировать врача' : 'Добавить врача'}</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <form onSubmit={handleSubmit}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField label="Фамилия" name="last_name" value={form.last_name} onChange={handleFieldChange} fullWidth required />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Имя" name="first_name" value={form.first_name} onChange={handleFieldChange} fullWidth required />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Отчество" name="patronymic" value={form.patronymic} onChange={handleFieldChange} fullWidth />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Email" name="email" value={form.email} onChange={handleFieldChange} fullWidth required />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Телефон" name="phone" value={form.phone} onChange={handleFieldChange} fullWidth
                InputProps={{ startAdornment: <span style={{ marginRight: 4 }}>+992</span>, inputProps: { maxLength: 9 } }}
                error={!!formErrors.phone}
                helperText={formErrors.phone || 'Введите 9 цифр номера'}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Дата рождения" name="birth_date" type="date" value={form.birth_date} onChange={handleFieldChange} fullWidth required InputLabelProps={{ shrink: true }} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel id="gender-label">Пол</InputLabel>
                <Select labelId="gender-label" name="gender" value={form.gender} onChange={handleFieldChange} label="Пол">
                  <MenuItem value="male">Мужской</MenuItem>
                  <MenuItem value="female">Женский</MenuItem>
                  <MenuItem value="other">Другое</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Адрес" name="address" value={form.address} onChange={handleFieldChange} fullWidth />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel>Отделение</InputLabel>
                <Select name="department_id" value={form.department_id} onChange={handleFieldChange} label="Отделение">
                  {departments.map((dept) => (
                    <MenuItem key={dept.department_id} value={dept.department_id}>{dept.name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel>Специализация</InputLabel>
                <Select name="specialization_id" value={form.specialization_id} onChange={handleFieldChange} label="Специализация">
                  {specsByDept.length > 0
                    ? specsByDept.map((spec) => (
                        <MenuItem key={spec.specialization_id} value={spec.specialization_id}>{spec.name}</MenuItem>
                      ))
                    : specializations.map((spec) => (
                        <MenuItem key={spec.specialization_id} value={spec.specialization_id}>{spec.name}</MenuItem>
                      ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Опыт (лет)" name="experience_years" type="number" value={form.experience_years} onChange={handleFieldChange} fullWidth />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Образование" name="education" value={form.education} onChange={handleFieldChange} fullWidth />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Оказываемые услуги" name="services" value={form.services} onChange={handleFieldChange} fullWidth multiline minRows={2} />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Дополнительная информация" name="additional_info" value={form.additional_info} onChange={handleFieldChange} fullWidth multiline minRows={2} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel control={<Switch checked={!!form.is_active} onChange={handleFieldChange} name="is_active" />} label="Активен" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel control={<Switch checked={!!form.is_available} onChange={handleFieldChange} name="is_available" />} label="Доступен для записи" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Пароль" name="password" type="password" value={form.password} onChange={handleFieldChange} fullWidth autoComplete="new-password"
                helperText={formErrors.password || (isEdit ? 'Оставьте пустым, если не хотите менять пароль' : 'Минимум 8 символов, заглавные и строчные буквы, цифры и спецсимволы')}
                error={!!formErrors.password}
                required={!isEdit}
              />
            </Grid>
          </Grid>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 3 }}>
            <Button onClick={onClose} disabled={loading}>Отмена</Button>
            <Button type="submit" variant="contained" disabled={loading || dictsLoading}>
              {loading ? <CircularProgress size={24} /> : isEdit ? 'Сохранить' : 'Добавить'}
            </Button>
          </Box>
        </form>
      </Box>
    </Modal>
  );
}
