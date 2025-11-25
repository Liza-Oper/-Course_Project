import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Box,
  Typography,
  TextField,
  Button,
  Paper,
  Grid,
  CircularProgress,
  Alert,
  Divider,
  FormControl,
  InputLabel,
  OutlinedInput,
  InputAdornment,
  IconButton,
  FormHelperText,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle
} from '@mui/material';
import { Visibility, VisibilityOff, ExpandMore, Lock, Email } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { authService } from '../services';
import api from '../services/api';
import axios from 'axios';

export default function AdminProfile() {
  const { currentUser, updateProfile, loading, error, setError } = useAuth();
  const navigate = useNavigate();
  const { addNotification } = useApp();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [patronymic, setPatronymic] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [newEmail, setNewEmail] = useState('');
  
  // Состояния для смены пароля
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  
  // Состояния для первого входа
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [isFirstLogin, setIsFirstLogin] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [passwordErrors, setPasswordErrors] = useState({});
  const [emailErrors, setEmailErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isPasswordLoading, setIsPasswordLoading] = useState(false);
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [checkingFirstLogin, setCheckingFirstLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const checkFirstLogin = async () => {
      try {
        const response = await authService.checkAdminFirstLogin();
        if (!isMounted) return;
        setIsFirstLogin(response.is_first_login);
        
        // Добавляем условие: редиректим только если это автоматический переход после логина
        // Для этого проверяем, есть ли параметр source=login в URL
        const searchParams = new URLSearchParams(window.location.search);
        const isFromLogin = searchParams.get('source') === 'login';
        
        if (!response.is_first_login && isFromLogin) {
          navigate('/staff-users', { replace: true });
        } else {
          if (currentUser) {
            setFirstName(currentUser.first_name || '');
            setLastName(currentUser.last_name || '');
            setPatronymic(currentUser.patronymic || '');
            setPhone(currentUser.phone || '');
            setEmail(currentUser.email || '');
          }
        }
      } catch (error) {
        console.error('Ошибка при проверке первого входа:', error);
        if (error.response && error.response.status === 403) {
          addNotification('У вас нет прав администратора', 'error');
          navigate('/');
        }
      } finally {
        if (isMounted) setCheckingFirstLogin(false);
      }
    };
    checkFirstLogin();
    return () => { isMounted = false; };
  }, [currentUser, addNotification, navigate]);

  const validateForm = () => {
    const errors = {};
    
    if (!firstName.trim()) errors.firstName = 'Имя обязательно для заполнения';
    if (!lastName.trim()) errors.lastName = 'Фамилия обязательна для заполнения';
    if (!phone.trim()) errors.phone = 'Телефон обязателен для заполнения';
    
    if (isFirstLogin) {
      if (!password) errors.password = 'Пароль обязателен для заполнения';
      if (!passwordConfirm) errors.passwordConfirm = 'Подтверждение пароля обязательно для заполнения';
      if (password && passwordConfirm && password !== passwordConfirm) {
        errors.passwordConfirm = 'Пароли не совпадают';
      }
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  const validatePasswordForm = () => {
    const errors = {};
    
    if (!currentPassword) errors.currentPassword = 'Текущий пароль обязателен';
    if (!newPassword) errors.newPassword = 'Новый пароль обязателен';
    if (!confirmNewPassword) errors.confirmNewPassword = 'Подтверждение пароля обязательно';
    
    if (newPassword && confirmNewPassword && newPassword !== confirmNewPassword) {
      errors.confirmNewPassword = 'Пароли не совпадают';
    }
    
    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  const validateEmailForm = () => {
    const errors = {};
    
    if (!newEmail) errors.newEmail = 'Email обязателен';
    if (newEmail && !/\S+@\S+\.\S+/.test(newEmail)) {
      errors.newEmail = 'Некорректный формат email';
    }
    
    setEmailErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    
    if (!validateForm()) return;

    setIsLoading(true);
    
    try {
      const userData = {
        first_name: firstName,
        last_name: lastName,
        patronymic,
        phone,
      };
      
      if (isFirstLogin && password) {
        userData.password = password;
        userData.password_confirm = passwordConfirm;
      }
      
      const response = await authService.updateAdminProfile(userData);
      
      addNotification('Профиль администратора успешно обновлен', 'success');
      if (isFirstLogin) {
        setIsFirstLogin(false);
      }
      
      // Обновляем данные пользователя в контексте
      updateProfile({
        first_name: firstName,
        last_name: lastName,
        patronymic,
        phone
      });
    } catch (error) {
      console.error('Ошибка при обновлении профиля:', error);
      
      if (error.response && error.response.data) {
        const serverErrors = {};
        Object.keys(error.response.data).forEach(key => {
          const errorMsg = Array.isArray(error.response.data[key]) 
            ? error.response.data[key].join(', ') 
            : error.response.data[key];
          serverErrors[key] = errorMsg;
        });
        setFormErrors(serverErrors);
      } else {
        addNotification('Произошла ошибка при обновлении профиля', 'error');
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleChangePassword = async (e) => {
    e.preventDefault();
    
    if (!validatePasswordForm()) return;
    
    setIsPasswordLoading(true);
    
    try {
      await authService.changePassword(
        currentPassword,
        newPassword,
        confirmNewPassword
      );
      
      addNotification('Пароль успешно изменен', 'success');
      setPasswordDialogOpen(false);
      
      // Очищаем поля после успешной смены пароля
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordErrors({});
    } catch (error) {
      console.error('Ошибка при смене пароля:', error);
      
      if (error.response && error.response.data) {
        const serverErrors = {};
        
        Object.keys(error.response.data).forEach(key => {
          let fieldKey = key;
          if (key === 'old_password') fieldKey = 'currentPassword';
          if (key === 'new_password') fieldKey = 'newPassword';
          if (key === 'confirm_password') fieldKey = 'confirmNewPassword';
          
          const errorMsg = Array.isArray(error.response.data[key]) 
            ? error.response.data[key].join(', ') 
            : error.response.data[key];
          
          serverErrors[fieldKey] = errorMsg;
        });
        
        setPasswordErrors(serverErrors);
      } else {
        addNotification('Произошла ошибка при смене пароля', 'error');
      }
    } finally {
      setIsPasswordLoading(false);
    }
  };
  
  const handleChangeEmail = async (e) => {
    e.preventDefault();
    console.log('handleChangeEmail вызван');
    if (!validateEmailForm()) {
      console.log('Валидация не пройдена');
      return;
    }
    console.log('Валидация пройдена, отправляю запрос');
    setIsEmailLoading(true);
    try {
      const token = localStorage.getItem('token');
      console.log('Данные для запроса:', {
        email: newEmail,
        first_name: firstName,
        last_name: lastName,
        patronymic: patronymic,
        phone: phone
      });
      const response = await axios.put(
        '/api/accounts/admin/profile/',
        { 
          email: newEmail,
          first_name: firstName,
          last_name: lastName,
          patronymic: patronymic,
          phone: phone
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      console.log('Ответ сервера:', response);
      if (response.status === 200) {
        addNotification('Email успешно изменен. Возможно потребуется повторная авторизация.', 'success');
        setEmailDialogOpen(false);
        setEmail(newEmail);
        setNewEmail('');
        setEmailErrors({});
      }
    } catch (error) {
      console.error('Ошибка при смене email:', error);
      if (error.response && error.response.data) {
        const serverErrors = {};
        Object.keys(error.response.data).forEach(key => {
          const errorMsg = Array.isArray(error.response.data[key]) 
            ? error.response.data[key].join(', ') 
            : error.response.data[key];
          serverErrors[key === 'email' ? 'newEmail' : key] = errorMsg;
        });
        setEmailErrors(serverErrors);
      } else {
        addNotification('Произошла ошибка при смене email', 'error');
      }
    } finally {
      setIsEmailLoading(false);
    }
  };

  if (checkingFirstLogin) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container component="main" maxWidth="md" sx={{ py: 4 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      
      {isFirstLogin && (
        <Alert 
          severity="info" 
          sx={{ mb: 3 }}
        >
          <Typography variant="subtitle1" component="div" gutterBottom>
            <strong>Добро пожаловать в систему!</strong>
          </Typography>
          <Typography variant="body2" component="div">
            Это ваш первый вход в качестве администратора. Пожалуйста, обновите ваш профиль и задайте новый безопасный пароль, прежде чем начать работу с системой.
          </Typography>
        </Alert>
      )}
      
      <Paper elevation={3} sx={{ p: { xs: 2, md: 4 }, borderRadius: 2 }}>
        <Typography variant="h5" component="h1" gutterBottom>
          {isFirstLogin ? 'Заполнение профиля администратора' : 'Профиль администратора'}
        </Typography>
        <Divider sx={{ mb: 3 }} />
        
        {checkingFirstLogin ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <form onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <TextField
                  id="lastName"
                  name="lastName"
                  label="Фамилия"
                  fullWidth
                  variant="outlined"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  error={!!formErrors.lastName}
                  helperText={formErrors.lastName}
                  disabled={isLoading}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  id="firstName"
                  name="firstName"
                  label="Имя"
                  fullWidth
                  variant="outlined"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  error={!!formErrors.firstName}
                  helperText={formErrors.firstName}
                  disabled={isLoading}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  id="patronymic"
                  name="patronymic"
                  label="Отчество"
                  fullWidth
                  variant="outlined"
                  value={patronymic}
                  onChange={(e) => setPatronymic(e.target.value)}
                  disabled={isLoading}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  id="phone"
                  name="phone"
                  label="Телефон"
                  fullWidth
                  variant="outlined"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  error={!!formErrors.phone}
                  helperText={formErrors.phone}
                  disabled={isLoading}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  id="email"
                  name="email"
                  label="Email"
                  fullWidth
                  variant="outlined"
                  value={email}
                  InputProps={{
                    readOnly: true,
                    endAdornment: !isFirstLogin && (
                      <InputAdornment position="end">
                        <Button 
                          onClick={() => setEmailDialogOpen(true)} 
                          startIcon={<Email />}
                        >
                          Изменить
                        </Button>
                      </InputAdornment>
                    )
                  }}
                  disabled
                />
              </Grid>
              
              {isFirstLogin && (
                <>
                  <Grid item xs={12}>
                    <Typography variant="subtitle1" sx={{ mt: 2, mb: 1, fontWeight: 'bold' }}>
                      Установка пароля
                    </Typography>
                    <Divider />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <FormControl 
                      variant="outlined" 
                      fullWidth
                      error={!!formErrors.password}
                    >
                      <InputLabel htmlFor="password">Новый пароль</InputLabel>
                      <OutlinedInput
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        endAdornment={
                          <InputAdornment position="end">
                            <IconButton
                              onClick={() => setShowPassword(!showPassword)}
                              edge="end"
                            >
                              {showPassword ? <VisibilityOff /> : <Visibility />}
                            </IconButton>
                          </InputAdornment>
                        }
                        label="Новый пароль"
                        required
                        disabled={isLoading}
                      />
                      {formErrors.password && (
                        <FormHelperText>{formErrors.password}</FormHelperText>
                      )}
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <FormControl 
                      variant="outlined" 
                      fullWidth
                      error={!!formErrors.passwordConfirm}
                    >
                      <InputLabel htmlFor="passwordConfirm">Подтвердите пароль</InputLabel>
                      <OutlinedInput
                        id="passwordConfirm"
                        type={showPasswordConfirm ? 'text' : 'password'}
                        value={passwordConfirm}
                        onChange={(e) => setPasswordConfirm(e.target.value)}
                        endAdornment={
                          <InputAdornment position="end">
                            <IconButton
                              onClick={() => setShowPasswordConfirm(!showPasswordConfirm)}
                              edge="end"
                            >
                              {showPasswordConfirm ? <VisibilityOff /> : <Visibility />}
                            </IconButton>
                          </InputAdornment>
                        }
                        label="Подтвердите пароль"
                        required
                        disabled={isLoading}
                      />
                      {formErrors.passwordConfirm && (
                        <FormHelperText>{formErrors.passwordConfirm}</FormHelperText>
                      )}
                    </FormControl>
                  </Grid>
                </>
              )}
              
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
                  {!isFirstLogin && (
                    <Button
                      variant="outlined"
                      color="primary"
                      startIcon={<Lock />}
                      onClick={() => setPasswordDialogOpen(true)}
                      disabled={isLoading}
                    >
                      Сменить пароль
                    </Button>
                  )}
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    sx={{ ml: 'auto' }}
                    disabled={isLoading || loading}
                  >
                    {isLoading ? (
                      <CircularProgress size={24} />
                    ) : isFirstLogin ? (
                      'Завершить настройку профиля'
                    ) : (
                      'Сохранить изменения'
                    )}
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </form>
        )}
      </Paper>
      
      {/* Диалог смены пароля */}
      <Dialog 
        open={passwordDialogOpen} 
        onClose={() => !isPasswordLoading && setPasswordDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Смена пароля</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Для смены пароля введите текущий пароль и новый пароль дважды.
          </DialogContentText>
          <Box component="form" onSubmit={handleChangePassword} noValidate>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <FormControl variant="outlined" fullWidth required error={!!passwordErrors.currentPassword}>
                  <InputLabel htmlFor="currentPassword">Текущий пароль</InputLabel>
                  <OutlinedInput
                    id="currentPassword"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    label="Текущий пароль"
                    disabled={isPasswordLoading}
                  />
                  {passwordErrors.currentPassword && <FormHelperText>{passwordErrors.currentPassword}</FormHelperText>}
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <FormControl variant="outlined" fullWidth required error={!!passwordErrors.newPassword}>
                  <InputLabel htmlFor="newPassword">Новый пароль</InputLabel>
                  <OutlinedInput
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    label="Новый пароль"
                    disabled={isPasswordLoading}
                  />
                  {passwordErrors.newPassword && <FormHelperText>{passwordErrors.newPassword}</FormHelperText>}
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <FormControl variant="outlined" fullWidth required error={!!passwordErrors.confirmNewPassword}>
                  <InputLabel htmlFor="confirmNewPassword">Подтверждение пароля</InputLabel>
                  <OutlinedInput
                    id="confirmNewPassword"
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    label="Подтверждение пароля"
                    disabled={isPasswordLoading}
                  />
                  {passwordErrors.confirmNewPassword && <FormHelperText>{passwordErrors.confirmNewPassword}</FormHelperText>}
                </FormControl>
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setPasswordDialogOpen(false)}
            disabled={isPasswordLoading}
          >
            Отмена
          </Button>
          <Button 
            onClick={handleChangePassword}
            variant="contained"
            disabled={isPasswordLoading}
            startIcon={isPasswordLoading ? <CircularProgress size={20} /> : null}
          >
            Изменить пароль
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Диалог смены email */}
      <Dialog 
        open={emailDialogOpen} 
        onClose={() => !isEmailLoading && setEmailDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Смена Email</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Для смены Email введите новый адрес электронной почты.
          </DialogContentText>
          <Box component="form" onSubmit={handleChangeEmail} noValidate>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  id="currentEmail"
                  label="Текущий Email"
                  value={email}
                  disabled
                  sx={{ mb: 2 }}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  required
                  fullWidth
                  id="newEmail"
                  label="Новый Email"
                  name="newEmail"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  error={!!emailErrors.newEmail}
                  helperText={emailErrors.newEmail}
                  disabled={isEmailLoading}
                />
              </Grid>
            </Grid>
            <DialogActions>
              <Button 
                onClick={() => setEmailDialogOpen(false)}
                disabled={isEmailLoading}
              >
                Отмена
              </Button>
              <Button 
                type="submit"
                variant="contained"
                disabled={isEmailLoading}
                startIcon={isEmailLoading ? <CircularProgress size={20} /> : null}
              >
                Изменить Email
              </Button>
            </DialogActions>
          </Box>
        </DialogContent>
      </Dialog>
    </Container>
  );
} 