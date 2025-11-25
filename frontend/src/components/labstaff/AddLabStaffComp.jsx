import React, { useState, useEffect } from 'react';
import { 
  Modal, 
  Box, 
  Typography, 
  Button,
  TextField,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  FormControlLabel,
  Switch,
  Divider
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import api from '../../services/api';

/**
 * Компонент для добавления или редактирования лаборанта
 * @param {Object} props
 * @param {boolean} props.open - Флаг открытия модального окна
 * @param {Function} props.onClose - Функция закрытия модального окна
 * @param {Function} props.onSuccess - Функция, вызываемая при успешном добавлении/редактировании
 * @param {string} props.mode - Режим работы компонента ('add' или 'edit')
 * @param {Object} props.labStaffData - Данные лаборанта (для режима редактирования)
 */
const AddLabStaffComp = ({ open, onClose, onSuccess, mode = 'add', labStaffData = null }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  
  // Состояние формы
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    patronymic: '',
    email: '',
    phone: '',
    gender: 'male',
    birth_date: null,
    address: '',
    experience_years: '',
    education: '',
    additional_info: '',
    is_active: true,
    password: '', // только для создания
  });

  // Отдельное состояние для смены пароля
  const [passwordData, setPasswordData] = useState({
    new_password: '',
    confirm_password: ''
  });

  // Отдельное состояние для смены email
  const [emailData, setEmailData] = useState({
    new_email: '',
    confirm_email: ''
  });

  // Инициализация данными для редактирования
  useEffect(() => {
    if (mode === 'edit' && labStaffData) {
      setFormData({
        first_name: labStaffData.first_name || '',
        last_name: labStaffData.last_name || '',
        patronymic: labStaffData.patronymic || '',
        email: labStaffData.email || '',
        phone: labStaffData.phone || '',
        gender: labStaffData.gender || 'male',
        birth_date: labStaffData.birth_date ? new Date(labStaffData.birth_date) : null,
        address: labStaffData.address || '',
        experience_years: labStaffData.experience_years || '',
        education: labStaffData.education || '',
        additional_info: labStaffData.additional_info || '',
        is_active: labStaffData.is_active !== false,
        password: '',
      });
      
      // Инициализируем новый email текущим значением
      setEmailData({
        new_email: labStaffData.email || '',
        confirm_email: ''
      });
    } else if (mode === 'add') {
      // Сброс формы при открытии в режиме добавления
      setFormData({
        first_name: '',
        last_name: '',
        patronymic: '',
        email: '',
        phone: '',
        gender: 'male',
        birth_date: null,
        address: '',
        experience_years: '',
        education: '',
        additional_info: '',
        is_active: true,
        password: '',
      });
      
      // Сбрасываем формы пароля и email
      setPasswordData({
        new_password: '',
        confirm_password: ''
      });
      
      setEmailData({
        new_email: '',
        confirm_email: ''
      });
      
      // Скрываем дополнительные формы
      setShowPasswordForm(false);
      setShowEmailForm(false);
    }
    
    // Сбрасываем сообщения при каждой инициализации
    setError('');
    setSuccessMessage('');
  }, [mode, labStaffData, open]);

  // Обработчик изменения полей формы
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  // Обработчик изменения полей формы смены пароля
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData({
      ...passwordData,
      [name]: value
    });
  };

  // Обработчик изменения полей формы смены email
  const handleEmailChange = (e) => {
    const { name, value } = e.target;
    setEmailData({
      ...emailData,
      [name]: value
    });
  };

  // Обработчик изменения даты
  const handleDateChange = (date) => {
    setFormData({
      ...formData,
      birth_date: date
    });
  };

  // Отправка формы основной
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      // Формируем данные для профиля лаборанта
      const labStaffProfileData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        patronymic: formData.patronymic || '',
        email: formData.email,
        phone: formData.phone || '',
        gender: formData.gender,
        birth_date: formData.birth_date ? formData.birth_date.toISOString().split('T')[0] : null,
        address: formData.address,
        experience_years: parseInt(formData.experience_years) || 0,
        education: formData.education || '',
        additional_info: formData.additional_info || '',
        is_active: formData.is_active,
      };

      if (mode === 'add') {
        labStaffProfileData.password = formData.password;
        // Создание нового лаборанта (и пользователя, и профиля)
        const response = await api.post('/api/accounts/lab-staff/', labStaffProfileData);
        console.log('Ответ от POST /api/accounts/lab-staff/:', response.data);
        if (onSuccess) onSuccess();
        onClose();
      } else {
        // Редактирование: сначала обновляем пользователя
        const userId = labStaffData.user_id;
        const userData = {
          first_name: formData.first_name,
          last_name: formData.last_name,
          patronymic: formData.patronymic || '',
          email: formData.email,
          phone: formData.phone || '',
          gender: formData.gender,
          birth_date: formData.birth_date ? formData.birth_date.toISOString().split('T')[0] : null,
          address: formData.address,
          is_active: formData.is_active,
        };
        await api.put(`/api/accounts/staff-users/${userId}/`, userData);

        // Затем обновляем профиль лаборанта
        const profileData = {
          experience_years: parseInt(formData.experience_years) || 0,
          education: formData.education || '',
          additional_info: formData.additional_info || '',
        };
        try {
          await api.put(`/api/accounts/lab-staff/${userId}/`, profileData);
        } catch (profileError) {
          if (profileError.response && profileError.response.status === 404) {
            // Если профиль не существует, создаём
            await api.post('/api/accounts/lab-staff/', { ...labStaffProfileData, password: 'default_password' });
          } else {
            throw profileError;
          }
        }
        if (onSuccess) onSuccess({ ...labStaffData, ...formData });
        onClose();
      }
    } catch (error) {
      setError(
        error.response?.data?.detail ||
        JSON.stringify(error.response?.data) ||
        'Произошла ошибка при сохранении'
      );
    } finally {
      setLoading(false);
    }
  };

  // Смена пароля
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    
    // Проверка совпадения паролей
    if (passwordData.new_password !== passwordData.confirm_password) {
      setError('Пароли не совпадают');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccessMessage('');
    
    try {
      const labStaffId = labStaffData.user_id;
      const response = await api.put(`/api/accounts/staff-users/${labStaffId}/`, {
        password: passwordData.new_password
      });
      
      setSuccessMessage('Пароль успешно изменен');
      
      // Очищаем форму пароля
      setPasswordData({
        new_password: '',
        confirm_password: ''
      });
      
      // Скрываем форму пароля после успешного изменения
      setTimeout(() => {
        setShowPasswordForm(false);
      }, 2000);
      
    } catch (error) {
      console.error('Ошибка при смене пароля:', error);
      setError(
        error.response?.data?.detail || 
        JSON.stringify(error.response?.data) || 
        'Произошла ошибка при смене пароля'
      );
    } finally {
      setLoading(false);
    }
  };

  // Смена email
  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    
    // Проверка совпадения email
    if (emailData.new_email !== emailData.confirm_email) {
      setError('Email адреса не совпадают');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccessMessage('');
    
    try {
      const labStaffId = labStaffData.user_id;
      const response = await api.put(`/api/accounts/staff-users/${labStaffId}/`, {
        email: emailData.new_email
      });
      
      // Обновляем основные данные формы с новым email
      setFormData({
        ...formData,
        email: emailData.new_email
      });
      
      setSuccessMessage('Email успешно изменен');
      
      // Очищаем форму подтверждения email
      setEmailData({
        new_email: emailData.new_email,
        confirm_email: ''
      });
      
      // Скрываем форму email после успешного изменения
      setTimeout(() => {
        setShowEmailForm(false);
      }, 2000);
      
      // Вызываем onSuccess с обновленными данными
      if (onSuccess && response.data) {
        onSuccess(response.data);
      }
      
    } catch (error) {
      console.error('Ошибка при смене email:', error);
      setError(
        error.response?.data?.detail || 
        JSON.stringify(error.response?.data) || 
        'Произошла ошибка при смене email'
      );
    } finally {
      setLoading(false);
    }
  };

  // Переключение отображения формы пароля
  const togglePasswordForm = () => {
    setShowPasswordForm(!showPasswordForm);
    if (showEmailForm) setShowEmailForm(false);
    setError('');
    setSuccessMessage('');
  };

  // Переключение отображения формы email
  const toggleEmailForm = () => {
    setShowEmailForm(!showEmailForm);
    if (showPasswordForm) setShowPasswordForm(false);
    setError('');
    setSuccessMessage('');
  };

  return (
    <Modal
      open={open}
      onClose={loading ? null : onClose}
      aria-labelledby="add-labstaff-modal-title"
    >
      <Box sx={{ 
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: { xs: '95%', sm: '80%', md: 700 },
        bgcolor: 'background.paper',
        boxShadow: 24,
        p: 4,
        borderRadius: 2,
        maxHeight: '90vh',
        overflowY: 'auto'
      }}>
        <Typography id="add-labstaff-modal-title" variant="h6" component="h2" gutterBottom>
          {mode === 'add' ? 'Добавление нового лаборанта' : 'Редактирование лаборанта'}
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        
        {successMessage && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {successMessage}
          </Alert>
        )}

        {/* Дополнительные опции для режима редактирования */}
        {mode === 'edit' && (
          <Box sx={{ mb: 3 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Button 
                  variant="outlined" 
                  color="primary" 
                  onClick={togglePasswordForm}
                  fullWidth
                >
                  {showPasswordForm ? 'Скрыть форму смены пароля' : 'Изменить пароль'}
                </Button>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Button 
                  variant="outlined" 
                  color="primary" 
                  onClick={toggleEmailForm}
                  fullWidth
                >
                  {showEmailForm ? 'Скрыть форму смены email' : 'Изменить email'}
                </Button>
              </Grid>
            </Grid>
          </Box>
        )}

        {/* Форма смены пароля */}
        {mode === 'edit' && showPasswordForm && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle1" gutterBottom>
              Изменение пароля
            </Typography>
            <form onSubmit={handlePasswordSubmit}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    name="new_password"
                    label="Новый пароль"
                    type="password"
                    value={passwordData.new_password}
                    onChange={handlePasswordChange}
                    fullWidth
                    required
                    disabled={loading}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    name="confirm_password"
                    label="Подтвердите новый пароль"
                    type="password"
                    value={passwordData.confirm_password}
                    onChange={handlePasswordChange}
                    fullWidth
                    required
                    disabled={loading}
                    error={passwordData.new_password !== passwordData.confirm_password && passwordData.confirm_password !== ''}
                    helperText={passwordData.new_password !== passwordData.confirm_password && passwordData.confirm_password !== '' ? 'Пароли не совпадают' : ''}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    disabled={loading}
                    fullWidth
                  >
                    {loading ? <CircularProgress size={24} /> : 'Сохранить пароль'}
                  </Button>
                </Grid>
              </Grid>
            </form>
            <Divider sx={{ mt: 3, mb: 3 }} />
          </Box>
        )}

        {/* Форма смены email */}
        {mode === 'edit' && showEmailForm && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle1" gutterBottom>
              Изменение email
            </Typography>
            <form onSubmit={handleEmailSubmit}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    name="new_email"
                    label="Новый email"
                    type="email"
                    value={emailData.new_email}
                    onChange={handleEmailChange}
                    fullWidth
                    required
                    disabled={loading}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    name="confirm_email"
                    label="Подтвердите новый email"
                    type="email"
                    value={emailData.confirm_email}
                    onChange={handleEmailChange}
                    fullWidth
                    required
                    disabled={loading}
                    error={emailData.new_email !== emailData.confirm_email && emailData.confirm_email !== ''}
                    helperText={emailData.new_email !== emailData.confirm_email && emailData.confirm_email !== '' ? 'Email адреса не совпадают' : ''}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    disabled={loading}
                    fullWidth
                  >
                    {loading ? <CircularProgress size={24} /> : 'Сохранить email'}
                  </Button>
                </Grid>
              </Grid>
            </form>
            <Divider sx={{ mt: 3, mb: 3 }} />
          </Box>
        )}

        {/* Основная форма */}
        <form onSubmit={handleSubmit}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                name="last_name"
                label="Фамилия"
                value={formData.last_name}
                onChange={handleChange}
                fullWidth
                required
                disabled={loading}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                name="first_name"
                label="Имя"
                value={formData.first_name}
                onChange={handleChange}
                fullWidth
                required
                disabled={loading}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                name="patronymic"
                label="Отчество"
                value={formData.patronymic}
                onChange={handleChange}
                fullWidth
                disabled={loading}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                name="email"
                label="Email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                fullWidth
                required
                disabled={loading || (mode === 'edit')}
                helperText={mode === 'edit' ? 'Для изменения email используйте кнопку "Изменить email"' : ''}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                name="phone"
                label="Телефон"
                value={formData.phone}
                onChange={handleChange}
                fullWidth
                disabled={loading}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth disabled={loading}>
                <InputLabel id="gender-label">Пол</InputLabel>
                <Select
                  labelId="gender-label"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  label="Пол"
                >
                  <MenuItem value="male">Мужской</MenuItem>
                  <MenuItem value="female">Женский</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <LocalizationProvider dateAdapter={AdapterDateFns}>
                <DatePicker
                  label="Дата рождения"
                  value={formData.birth_date}
                  onChange={handleDateChange}
                  renderInput={(params) => <TextField {...params} fullWidth />}
                  disabled={loading}
                />
              </LocalizationProvider>
            </Grid>

            <Grid item xs={12}>
              <TextField
                name="address"
                label="Адрес"
                value={formData.address}
                onChange={handleChange}
                fullWidth
                disabled={loading}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                name="experience_years"
                label="Опыт работы (лет)"
                type="number"
                value={formData.experience_years}
                onChange={handleChange}
                fullWidth
                inputProps={{ min: 0 }}
                disabled={loading}
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                name="education"
                label="Образование"
                value={formData.education}
                onChange={handleChange}
                fullWidth
                multiline
                rows={2}
                disabled={loading}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                name="additional_info"
                label="Дополнительная информация"
                value={formData.additional_info}
                onChange={handleChange}
                fullWidth
                multiline
                rows={3}
                disabled={loading}
              />
            </Grid>

            {mode === 'add' && (
              <Grid item xs={12}>
                <TextField
                  name="password"
                  label="Пароль"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  fullWidth
                  required
                  disabled={loading}
                />
              </Grid>
            )}

            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    name="is_active"
                    checked={formData.is_active}
                    onChange={handleChange}
                    disabled={loading}
                  />
                }
                label="Активен"
              />
            </Grid>

            <Grid item xs={12} sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button
                variant="outlined"
                onClick={onClose}
                disabled={loading}
              >
                Отмена
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : null}
              >
                {loading 
                  ? 'Сохранение...' 
                  : mode === 'add' 
                    ? 'Добавить лаборанта' 
                    : 'Сохранить изменения'
                }
              </Button>
            </Grid>
          </Grid>
        </form>
      </Box>
    </Modal>
  );
};

export default AddLabStaffComp; 