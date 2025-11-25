import React, { useState, useEffect } from 'react';
import { 
  Container, 
  Typography, 
  Grid,
  TextField,
  Button,
  Box,
  CircularProgress,
  Divider,
  Avatar,
  Stack,
  Card,
  CardContent,
  CardHeader,
  IconButton,
  Chip,
  Alert,
  Tooltip,
  useTheme,
  Snackbar,
  useMediaQuery
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import PersonIcon from '@mui/icons-material/Person';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import EventIcon from '@mui/icons-material/Event';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import WcIcon from '@mui/icons-material/Wc';
import LockIcon from '@mui/icons-material/Lock';
import axios from 'axios';

const ProfilePatient = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { currentUser, updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    patronymic: '',
    phone: '',
    gender: '',
    birth_date: '',
    address: ''
  });
  const [passwordData, setPasswordData] = useState({
    old_password: '',
    new_password: '',
    confirm_password: ''
  });
  const [updateStatus, setUpdateStatus] = useState({ show: false, message: '', type: 'success' });
  const [submitting, setSubmitting] = useState(false);
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);

  useEffect(() => {
    if (currentUser) {
      // Инициализируем formData данными из currentUser
      setFormData({
        first_name: currentUser.first_name || '',
        last_name: currentUser.last_name || '',
        patronymic: currentUser.patronymic || '',
        phone: currentUser.phone || '',
        gender: currentUser.gender || '',
        birth_date: currentUser.birth_date || '',
        address: currentUser.address || ''
      });
      setLoading(false);
    }
  }, [currentUser]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData({
      ...passwordData,
      [name]: value
    });
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordSubmitting(true);
    try {
      if (!passwordData.old_password || !passwordData.new_password || !passwordData.confirm_password) {
        setUpdateStatus({
          show: true,
          message: 'Пожалуйста, заполните все поля для смены пароля',
          type: 'error'
        });
        setPasswordSubmitting(false);
        return;
      }
      if (passwordData.new_password !== passwordData.confirm_password) {
        setUpdateStatus({
          show: true,
          message: 'Новые пароли не совпадают',
          type: 'error'
        });
        setPasswordSubmitting(false);
        return;
      }
      const token = localStorage.getItem('token');
      await axios.post(
        '/api/accounts/change-password/',
        passwordData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      setUpdateStatus({
        show: true,
        message: 'Пароль успешно изменён',
        type: 'success'
      });
      setPasswordData({ old_password: '', new_password: '', confirm_password: '' });
    } catch (error) {
      setUpdateStatus({
        show: true,
        message: error.response?.data?.detail || error.response?.data?.message || 'Ошибка при смене пароля',
        type: 'error'
      });
    } finally {
      setPasswordSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(
        '/api/accounts/me/update/',
        formData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      if (response.status === 200) {
        if (updateUser) {
          updateUser(response.data);
        }
        setUpdateStatus({
          show: true,
          message: 'Профиль успешно обновлен',
          type: 'success'
        });
        setIsEditing(false);
      }
    } catch (error) {
      setUpdateStatus({
        show: true,
        message: error.response?.data?.detail || error.response?.data?.message || 'Произошла ошибка при обновлении профиля',
        type: 'error'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseSnackbar = () => {
    setUpdateStatus({ ...updateStatus, show: false });
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '70vh' }}>
        <CircularProgress size={60} sx={{ mb: 2 }} />
        <Typography variant="h6" color="text.secondary">
          Загрузка данных профиля...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Container maxWidth="md" sx={{ py: 5 }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
        <Button variant="outlined" onClick={() => window.location.reload()}>
          Повторить загрузку
        </Button>
      </Container>
    );
  }

  if (!currentUser) {
    return (
      <Container maxWidth="md">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth={isMobile ? 'sm' : 'md'} sx={{ py: isMobile ? 2 : 5, px: isMobile ? 0.5 : 2 }}>
      <Snackbar 
        open={updateStatus.show} 
        autoHideDuration={6000} 
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={updateStatus.type} sx={{ width: '100%' }}>
          {updateStatus.message}
        </Alert>
      </Snackbar>
    
      <Box 
        sx={{ 
          background: `linear-gradient(135deg, ${theme.palette.primary.light}, ${theme.palette.primary.main})`,
          borderRadius: 2,
          p: isMobile ? 1.5 : 3,
          mb: isMobile ? 2 : 4,
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          gap: isMobile ? 2 : 3,
          flexDirection: isMobile ? 'column' : 'row',
          textAlign: isMobile ? 'center' : 'left'
        }}
      >
        <Avatar 
          src={currentUser?.photo || currentUser?.avatar_url} 
          sx={{ 
            width: isMobile ? 70 : 120, 
            height: isMobile ? 70 : 120, 
            border: '3px solid white',
            boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
            mx: isMobile ? 'auto' : 0
          }}
        />
        <Box>
          <Typography variant={isMobile ? 'h6' : 'h4'} component="h1" fontWeight="bold">
            {currentUser?.first_name} {currentUser?.last_name}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, mt: 1, justifyContent: isMobile ? 'center' : 'flex-start', flexWrap: 'wrap' }}>
            <Chip 
              icon={<HealthAndSafetyIcon fontSize={isMobile ? 'small' : 'medium'} />} 
              label="Пациент" 
              sx={{ 
                color: 'white', 
                bgcolor: 'rgba(255,255,255,0.15)',
                '& .MuiChip-icon': { color: 'white' },
                fontSize: isMobile ? 13 : 16
              }} 
            />
            <Chip 
              icon={<EventIcon fontSize={isMobile ? 'small' : 'medium'} />} 
              label={`Регистрация: ${currentUser?.created_at ? new Date(currentUser.created_at).toLocaleDateString('ru-RU') : ''}`} 
              sx={{ 
                color: 'white', 
                bgcolor: 'rgba(255,255,255,0.15)',
                '& .MuiChip-icon': { color: 'white' },
                fontSize: isMobile ? 13 : 16
              }} 
            />
          </Box>
        </Box>
      </Box>

      {/* Персональные данные */}
      <Card elevation={3} sx={{ mb: isMobile ? 2 : 3, overflow: 'visible' }}>
        <CardHeader 
          title={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <PersonIcon color="primary" fontSize={isMobile ? 'small' : 'medium'} />
              <Typography variant={isMobile ? 'subtitle1' : 'h6'}>Персональные данные</Typography>
            </Box>
          }
          action={
            !isEditing ? (
              <Tooltip title="Редактировать профиль">
                <IconButton 
                  onClick={() => setIsEditing(true)} 
                  color="primary"
                  sx={{ bgcolor: 'rgba(25, 118, 210, 0.08)', '&:hover': { bgcolor: 'rgba(25, 118, 210, 0.15)' } }}
                  size={isMobile ? 'small' : 'medium'}
                >
                  <EditIcon fontSize={isMobile ? 'small' : 'medium'} />
                </IconButton>
              </Tooltip>
            ) : null
          }
          sx={{ borderBottom: 1, borderColor: 'divider', px: isMobile ? 1 : 2, py: isMobile ? 1 : 2 }}
        />
        <CardContent sx={{ px: isMobile ? 1 : 2, py: isMobile ? 1 : 2 }}>
          {isEditing ? (
            <form onSubmit={handleSubmit}>
              <Grid container spacing={isMobile ? 1 : 2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Имя"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleInputChange}
                    fullWidth
                    margin="normal"
                    size={isMobile ? 'small' : 'medium'}
                    InputProps={{
                      startAdornment: <PersonIcon color="action" sx={{ mr: 1 }} fontSize={isMobile ? 'small' : 'medium'} />
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Фамилия"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleInputChange}
                    fullWidth
                    margin="normal"
                    size={isMobile ? 'small' : 'medium'}
                    InputProps={{
                      startAdornment: <PersonIcon color="action" sx={{ mr: 1 }} fontSize={isMobile ? 'small' : 'medium'} />
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Отчество"
                    name="patronymic"
                    value={formData.patronymic}
                    onChange={handleInputChange}
                    fullWidth
                    margin="normal"
                    size={isMobile ? 'small' : 'medium'}
                    InputProps={{
                      startAdornment: <PersonIcon color="action" sx={{ mr: 1 }} fontSize={isMobile ? 'small' : 'medium'} />
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Телефон"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    fullWidth
                    margin="normal"
                    size={isMobile ? 'small' : 'medium'}
                    InputProps={{
                      startAdornment: <PhoneIcon color="action" sx={{ mr: 1 }} fontSize={isMobile ? 'small' : 'medium'} />
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Пол"
                    name="gender"
                    select
                    SelectProps={{ native: true }}
                    value={formData.gender}
                    onChange={handleInputChange}
                    fullWidth
                    margin="normal"
                    size={isMobile ? 'small' : 'medium'}
                    InputProps={{
                      startAdornment: <WcIcon color="action" sx={{ mr: 1 }} fontSize={isMobile ? 'small' : 'medium'} />
                    }}
                  >
                    <option value=""></option>
                    <option value="male">Мужской</option>
                    <option value="female">Женский</option>
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Дата рождения"
                    name="birth_date"
                    type="date"
                    value={formData.birth_date}
                    onChange={handleInputChange}
                    fullWidth
                    margin="normal"
                    size={isMobile ? 'small' : 'medium'}
                    InputLabelProps={{ shrink: true }}
                    InputProps={{
                      startAdornment: <EventIcon color="action" sx={{ mr: 1 }} fontSize={isMobile ? 'small' : 'medium'} />
                    }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Адрес"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    fullWidth
                    margin="normal"
                    size={isMobile ? 'small' : 'medium'}
                    InputProps={{
                      startAdornment: <PersonIcon color="action" sx={{ mr: 1 }} fontSize={isMobile ? 'small' : 'medium'} />
                    }}
                  />
                </Grid>
              </Grid>
              <Box sx={{ mt: isMobile ? 2 : 3, display: 'flex', gap: 2, flexDirection: isMobile ? 'column' : 'row' }}>
                <Button 
                  type="submit" 
                  variant="contained" 
                  startIcon={<SaveIcon fontSize={isMobile ? 'small' : 'medium'} />}
                  sx={{ borderRadius: 2, px: isMobile ? 1.5 : 3 }}
                  disabled={submitting}
                  fullWidth={isMobile}
                  size={isMobile ? 'medium' : 'large'}
                >
                  {submitting ? <CircularProgress size={24} /> : 'Сохранить'}
                </Button>
                <Button 
                  variant="outlined" 
                  onClick={() => {
                    // Возвращаем formData к первоначальным значениям из currentUser
                    setFormData({
                      first_name: currentUser.first_name || '',
                      last_name: currentUser.last_name || '',
                      patronymic: currentUser.patronymic || '',
                      phone: currentUser.phone || '',
                      gender: currentUser.gender || '',
                      birth_date: currentUser.birth_date || '',
                      address: currentUser.address || ''
                    });
                    setIsEditing(false);
                  }}
                  startIcon={<CancelIcon fontSize={isMobile ? 'small' : 'medium'} />}
                  sx={{ borderRadius: 2 }}
                  disabled={submitting}
                  fullWidth={isMobile}
                  size={isMobile ? 'medium' : 'large'}
                >
                  Отмена
                </Button>
              </Box>
            </form>
          ) : (
            <Stack spacing={isMobile ? 1.5 : 2}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <PersonIcon color="primary" fontSize={isMobile ? 'small' : 'medium'} />
                <Typography variant={isMobile ? 'body2' : 'body1'}>
                  <strong>ФИО:</strong> {currentUser.last_name} {currentUser.first_name} {currentUser.patronymic || ''}
                </Typography>
              </Box>
              <Divider />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <PhoneIcon color="primary" fontSize={isMobile ? 'small' : 'medium'} />
                <Typography variant={isMobile ? 'body2' : 'body1'}>
                  <strong>Телефон:</strong> {currentUser.phone || 'Не указан'}
                </Typography>
              </Box>
              <Divider />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <WcIcon color="primary" fontSize={isMobile ? 'small' : 'medium'} />
                <Typography variant={isMobile ? 'body2' : 'body1'}>
                  <strong>Пол:</strong> {currentUser.gender === 'male' ? 'Мужской' : currentUser.gender === 'female' ? 'Женский' : 'Не указан'}
                </Typography>
              </Box>
              <Divider />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <EventIcon color="primary" fontSize={isMobile ? 'small' : 'medium'} />
                <Typography variant={isMobile ? 'body2' : 'body1'}>
                  <strong>Дата рождения:</strong> {currentUser.birth_date ? new Date(currentUser.birth_date).toLocaleDateString() : 'Не указана'}
                </Typography>
              </Box>
            </Stack>
          )}
        </CardContent>
      </Card>

      <Card elevation={3} sx={{ mb: isMobile ? 2 : 3, overflow: 'visible' }}>
        <CardHeader
          title={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <LockIcon color="primary" fontSize={isMobile ? 'small' : 'medium'} />
              <Typography variant={isMobile ? 'subtitle1' : 'h6'}>Изменить пароль</Typography>
            </Box>
          }
          sx={{ borderBottom: 1, borderColor: 'divider', px: isMobile ? 1 : 2, py: isMobile ? 1 : 2 }}
        />
        <CardContent sx={{ px: isMobile ? 1 : 2, py: isMobile ? 1 : 2 }}>
          <form onSubmit={handlePasswordSubmit}>
            <Grid container spacing={isMobile ? 1 : 2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Старый пароль"
                  name="old_password"
                  type="password"
                  value={passwordData.old_password}
                  onChange={handlePasswordChange}
                  fullWidth
                  margin="normal"
                  size={isMobile ? 'small' : 'medium'}
                  InputProps={{
                    startAdornment: <LockIcon color="action" sx={{ mr: 1 }} fontSize={isMobile ? 'small' : 'medium'} />
                  }}
                  autoComplete="current-password"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Новый пароль"
                  name="new_password"
                  type="password"
                  value={passwordData.new_password}
                  onChange={handlePasswordChange}
                  fullWidth
                  margin="normal"
                  size={isMobile ? 'small' : 'medium'}
                  InputProps={{
                    startAdornment: <LockIcon color="action" sx={{ mr: 1 }} fontSize={isMobile ? 'small' : 'medium'} />
                  }}
                  autoComplete="new-password"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Подтвердите новый пароль"
                  name="confirm_password"
                  type="password"
                  value={passwordData.confirm_password}
                  onChange={handlePasswordChange}
                  fullWidth
                  margin="normal"
                  size={isMobile ? 'small' : 'medium'}
                  InputProps={{
                    startAdornment: <LockIcon color="action" sx={{ mr: 1 }} fontSize={isMobile ? 'small' : 'medium'} />
                  }}
                  autoComplete="new-password"
                />
              </Grid>
            </Grid>
            <Box sx={{ mt: isMobile ? 2 : 3, display: 'flex', gap: 2, flexDirection: isMobile ? 'column' : 'row' }}>
              <Button
                type="submit"
                variant="contained"
                startIcon={<SaveIcon fontSize={isMobile ? 'small' : 'medium'} />}
                sx={{ borderRadius: 2, px: isMobile ? 1.5 : 3 }}
                disabled={passwordSubmitting}
                fullWidth={isMobile}
                size={isMobile ? 'medium' : 'large'}
              >
                {passwordSubmitting ? <CircularProgress size={24} /> : 'Сменить пароль'}
              </Button>
            </Box>
          </form>
        </CardContent>
      </Card>
    </Container>
  );
};

export default ProfilePatient; 