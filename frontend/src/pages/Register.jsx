import React, { useState, useEffect } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { 
  Container, 
  Box, 
  Typography, 
  TextField, 
  Button, 
  Paper, 
  Link, 
  CircularProgress,
  Alert,
  Grid,
  FormHelperText,
  Snackbar,
  InputAdornment,
  Divider,
  FormControl,
  FormLabel,
  RadioGroup,
  Radio,
  FormControlLabel,
  Stepper,
  Step,
  StepLabel,
  Card,
  CardContent
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import ThemeToggle from '../components/ThemeToggle';

export default function Register() {
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    patronymic: '',
    email: '',
    phone: '',
    birth_date: '',
    password: '',
    password_confirm: '',
    medical_card_number: '',
    gender: 'male',
    address: '',
  });
  
  const [formErrors, setFormErrors] = useState({
    first_name: '',
    last_name: '',
    patronymic: '',
    email: '',
    phone: '',
    birth_date: '',
    password: '',
    password_confirm: '',
    medical_card_number: '',
    gender: '',
    address: '',
  });
  
  const [serverError, setServerError] = useState('');
  const { register, error, loading, currentUser, setError, resendConfirmationEmail } = useAuth();
  const navigate = useNavigate();
  const [success, setSuccess] = useState(false);
  const [step, setStep] = useState(1); // 1 — регистрация, 2 — ввод кода, 3 — успех
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [codeLoading, setCodeLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [formStep, setFormStep] = useState(0); // Для многошаговой формы

  useEffect(() => {
    // Если пользователь уже авторизован, перенаправляем на главную
    if (currentUser) {
      navigate('/');
    }
    
    // Очищаем ошибки при монтировании компонента
    return () => setError(null);
  }, [currentUser, navigate, setError]);
  
  // Обработчик для серверных ошибок
  useEffect(() => {
    if (error) {
      if (typeof error === 'object') {
        // Обрабатываем ошибки с сервера в формате JSON
        const newFormErrors = { ...formErrors };
        let hasFieldErrors = false;
        
        Object.keys(error).forEach(key => {
          if (key in newFormErrors) {
            newFormErrors[key] = Array.isArray(error[key]) 
              ? error[key][0] 
              : error[key];
            hasFieldErrors = true;
          }
        });
        
        setFormErrors(newFormErrors);
        
        // Если есть общая ошибка или ошибки, не относящиеся к конкретным полям
        if (error.detail || error.non_field_errors || !hasFieldErrors) {
          const errorMessage = 
            error.detail || 
            (error.non_field_errors && Array.isArray(error.non_field_errors) 
              ? error.non_field_errors[0] 
              : error.non_field_errors) ||
            'Произошла ошибка при регистрации. Пожалуйста, попробуйте снова.';
          
          setServerError(errorMessage);
        }
      } else if (typeof error === 'string') {
        setServerError(error);
      }
    }
  }, [error]);

  // Таймер для повторной отправки кода
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  const validateField = (name, value) => {
    let errorMessage = '';
    
    switch(name) {
      case 'first_name':
        if (!value.trim()) {
          errorMessage = 'Имя обязательно для заполнения';
        } else if (value.trim().length < 2) {
          errorMessage = 'Имя должно содержать не менее 2 символов';
        } else if (!/^[А-Яа-яA-Za-z\s-]+$/.test(value.trim())) {
          errorMessage = 'Имя может содержать только буквы, пробелы и дефисы';
        }
        break;
        
      case 'last_name':
        if (!value.trim()) {
          errorMessage = 'Фамилия обязательна для заполнения';
        } else if (value.trim().length < 2) {
          errorMessage = 'Фамилия должна содержать не менее 2 символов';
        } else if (!/^[А-Яа-яA-Za-z\s-]+$/.test(value.trim())) {
          errorMessage = 'Фамилия может содержать только буквы, пробелы и дефисы';
        }
        break;
        
      case 'patronymic':
        if (value && value.length < 2) {
          errorMessage = 'Отчество должно содержать не менее 2 символов';
        } else if (value && !/^[А-Яа-яA-Za-z\s-]+$/.test(value.trim())) {
          errorMessage = 'Отчество может содержать только буквы, пробелы и дефисы';
        }
        break;
        
      case 'email':
        if (!value) {
          errorMessage = 'Email обязателен для заполнения';
        } else {
          // Более строгая проверка email
          const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
          if (!emailRegex.test(value)) {
            errorMessage = 'Введите корректный email';
          }
        }
        break;
        
      case 'phone':
        if (value) {
          // Проверяем, что введены только цифры и их 9
          const phoneRegex = /^\d{9}$/;
          if (!phoneRegex.test(value)) {
            errorMessage = 'Номер должен содержать 9 цифр';
          }
        }
        break;
        
      case 'birth_date':
        // Поле необязательное, поэтому проверяем только корректность даты, если она введена
        if (value) {
          const birthDate = new Date(value);
          const today = new Date();
          
          // Проверяем валидность даты
          if (isNaN(birthDate.getTime())) {
            errorMessage = 'Пожалуйста, введите корректную дату';
          }
          // Проверяем, что дата не в будущем
          else if (birthDate > today) {
            errorMessage = 'Дата рождения не может быть в будущем';
          }
          // Проверяем, что пользователю не больше 120 лет
          else {
            const maxAge = new Date();
            maxAge.setFullYear(today.getFullYear() - 120);
            if (birthDate < maxAge) {
              errorMessage = 'Пожалуйста, проверьте дату рождения';
            }
          }
        }
        break;
        
      case 'password':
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
          errorMessage = 'Пароль должен содержать хотя бы один специальный символ (!@#$%^&*)';
        }
        break;
        
      case 'password_confirm':
        if (!value) {
          errorMessage = 'Подтверждение пароля обязательно';
        } else if (value !== formData.password) {
          errorMessage = 'Пароли не совпадают';
        }
        break;
        
      case 'medical_card_number':
        if (value && value.length < 2) {
          errorMessage = '№Мед.карты должен содержать не менее 2 символов';
        }
        break;
        
      case 'address':
        if (value && value.length < 5) {
          errorMessage = 'Адрес должен содержать не менее 5 символов';
        }
        break;
        
      default:
        break;
    }
    
    return errorMessage;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Если это телефон, форматируем его - принимаем только цифры
    let formattedValue = value;
    if (name === 'phone' && value) {
      // Удаляем все нецифровые символы
      formattedValue = value.replace(/\D/g, '');
      
      // Ограничиваем длину до 9 цифр
      if (formattedValue.length > 9) {
        formattedValue = formattedValue.substring(0, 9);
      }
    }
    
    setFormData({
      ...formData,
      [name]: formattedValue
    });
    
    // Валидация поля при изменении
    const errorMessage = validateField(name, formattedValue);
    setFormErrors({
      ...formErrors,
      [name]: errorMessage
    });
    
    // Если это поле password, нужно проверить password_confirm
    if (name === 'password' && formData.password_confirm) {
      const confirmError = formData.password_confirm !== formattedValue ? 'Пароли не совпадают' : '';
      setFormErrors(prev => ({
        ...prev,
        password_confirm: confirmError
      }));
    }
    
    // Сбрасываем общую ошибку сервера при изменении любого поля
    if (serverError) {
      setServerError('');
    }
  };

  const handleRadioChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const validateForm = () => {
    let isValid = true;
    const newFormErrors = { ...formErrors };
    
    // Проверяем только поля текущего шага
    const fieldsToValidate = getFieldsForStep(formStep);
    
    fieldsToValidate.forEach(name => {
      const errorMessage = validateField(name, formData[name]);
      newFormErrors[name] = errorMessage;
      
      if (errorMessage) {
        isValid = false;
      }
    });
    
    setFormErrors(newFormErrors);
    return isValid;
  };

  const getFieldsForStep = (step) => {
    switch(step) {
      case 0: // Персональные данные
        return ['first_name', 'last_name', 'patronymic', 'gender', 'birth_date'];
      case 1: // Контактная информация
        return ['email', 'phone', 'address'];
      case 2: // Медицинская информация и пароль
        return ['medical_card_number', 'password', 'password_confirm'];
      default:
        return [];
    }
  };

  const handleNextStep = () => {
    // Проверяем валидность полей текущего шага
    if (validateForm()) {
      setFormStep(prevStep => prevStep + 1);
    }
  };

  const handlePrevStep = () => {
    setFormStep(prevStep => prevStep - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setServerError('');
    
    // Проверяем валидность всех полей
    let isValid = true;
    const newFormErrors = { ...formErrors };
    
    Object.keys(formData).forEach(name => {
      const errorMessage = validateField(name, formData[name]);
      newFormErrors[name] = errorMessage;
      
      if (errorMessage) {
        isValid = false;
      }
    });
    
    setFormErrors(newFormErrors);
    if (!isValid) return;
    
    const submissionData = {
      ...formData,
      role: 'patient'
    };
    if (submissionData.phone) {
      submissionData.phone = '+992' + submissionData.phone;
    }
    try {
      // Новый endpoint: регистрация с отправкой кода
      await register(submissionData, false); // false — не логинить сразу
      setStep(2);
      setResendTimer(60); // 60 секунд до повторной отправки
    } catch (err) {
      setSuccess(false);
    }
  };

  // Подтверждение кода
  const handleCodeSubmit = async (e) => {
    e.preventDefault();
    setCodeError('');
    setServerError('');
    if (!code || code.length !== 6) {
      setCodeError('Введите 6-значный код');
      return;
    }
    setCodeLoading(true);
    try {
      // Новый endpoint: подтверждение кода
      await fetch('/api/accounts/verify-registration-code/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email, code })
      }).then(async r => {
        if (!r.ok) throw new Error('Ошибка подтверждения');
      });
      setStep(3);
    } catch (err) {
      setCodeError('Неверный или просроченный код');
    } finally {
      setCodeLoading(false);
    }
  };

  // Повторная отправка кода
  const handleResendCode = async () => {
    setServerError('');
    setCodeError('');
    setCodeLoading(true);
    try {
      await fetch('/api/accounts/resend-registration-code/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email })
      });
      setResendTimer(60);
    } catch {
      setServerError('Не удалось отправить код. Попробуйте позже.');
    } finally {
      setCodeLoading(false);
    }
  };

  const hasError = (field) => {
    return Boolean(formErrors[field]);
  };

  const renderStepContent = (step) => {
    switch (step) {
      case 0: // Персональные данные
        return (
          <>
            <Card variant="outlined" sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2 }}>Персональные данные</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      required
                      fullWidth
                      id="first_name"
                      label="Имя"
                      name="first_name"
                      autoComplete="given-name"
                      value={formData.first_name}
                      onChange={handleChange}
                      disabled={loading}
                      error={hasError('first_name')}
                      helperText={formErrors.first_name}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      required
                      fullWidth
                      id="last_name"
                      label="Фамилия"
                      name="last_name"
                      autoComplete="family-name"
                      value={formData.last_name}
                      onChange={handleChange}
                      disabled={loading}
                      error={hasError('last_name')}
                      helperText={formErrors.last_name}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      id="patronymic"
                      label="Отчество"
                      name="patronymic"
                      autoComplete="additional-name"
                      value={formData.patronymic}
                      onChange={handleChange}
                      disabled={loading}
                      error={hasError('patronymic')}
                      helperText={formErrors.patronymic}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      id="birth_date"
                      label="Дата рождения"
                      name="birth_date"
                      type="date"
                      value={formData.birth_date}
                      onChange={handleChange}
                      disabled={loading}
                      error={hasError('birth_date')}
                      helperText={formErrors.birth_date}
                      InputLabelProps={{ shrink: true }}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <FormControl component="fieldset">
                      <FormLabel component="legend">Пол</FormLabel>
                      <RadioGroup
                        row
                        name="gender"
                        value={formData.gender}
                        onChange={handleRadioChange}
                      >
                        <FormControlLabel value="male" control={<Radio />} label="Мужской" />
                        <FormControlLabel value="female" control={<Radio />} label="Женский" />
                      </RadioGroup>
                    </FormControl>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </>
        );
        
      case 1: // Контактная информация
        return (
          <>
            <Card variant="outlined" sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2 }}>Контактная информация</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <TextField
                      required
                      fullWidth
                      id="email"
                      label="Email"
                      name="email"
                      autoComplete="email"
                      value={formData.email}
                      onChange={handleChange}
                      disabled={loading}
                      error={hasError('email')}
                      helperText={formErrors.email}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      id="phone"
                      label="Телефон"
                      name="phone"
                      autoComplete="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      disabled={loading}
                      error={hasError('phone')}
                      helperText={formErrors.phone || 'Введите 9 цифр номера'}
                      InputProps={{
                        startAdornment: <InputAdornment position="start">+992</InputAdornment>,
                        inputProps: {
                          maxLength: 9,
                        }
                      }}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      id="address"
                      label="Адрес"
                      name="address"
                      autoComplete="address-line1"
                      value={formData.address}
                      onChange={handleChange}
                      disabled={loading}
                      error={hasError('address')}
                      helperText={formErrors.address}
                      multiline
                      rows={2}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </>
        );
        
      case 2: // Медицинская информация и пароль
        return (
          <>
            <Card variant="outlined" sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2 }}>Медицинская информация</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      id="medical_card_number"
                      label="№Мед.карты"
                      name="medical_card_number"
                      value={formData.medical_card_number || ''}
                      onChange={handleChange}
                      disabled={loading}
                      error={hasError('medical_card_number')}
                      helperText={formErrors.medical_card_number}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
            
            <Card variant="outlined" sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2 }}>Данные для входа</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <TextField
                      required
                      fullWidth
                      name="password"
                      label="Пароль"
                      type="password"
                      id="password"
                      autoComplete="new-password"
                      value={formData.password}
                      onChange={handleChange}
                      disabled={loading}
                      error={hasError('password')}
                      helperText={formErrors.password || 'Минимум 8 символов, заглавные и строчные буквы, цифры и спецсимволы'}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      required
                      fullWidth
                      name="password_confirm"
                      label="Подтверждение пароля"
                      type="password"
                      id="password_confirm"
                      autoComplete="new-password"
                      value={formData.password_confirm}
                      onChange={handleChange}
                      disabled={loading}
                      error={hasError('password_confirm')}
                      helperText={formErrors.password_confirm}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </>
        );
        
      default:
        return null;
    }
  };

  return (
    <Container component="main" maxWidth="md">
      <ThemeToggle position="absolute" elevated={true} />
      
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          marginBottom: 4
        }}
      >
        {step === 1 && (
          <Paper elevation={3} sx={{ padding: 4, width: '100%' }}>
            <Typography component="h1" variant="h5" align="center" gutterBottom>
              Регистрация нового пользователя
            </Typography>
            
            {serverError && (
              <Alert severity="error" sx={{ mb: 2, width: '100%' }}>
                {serverError}
                {formData.email && (
                  <Button
                    size="small"
                    sx={{ ml: 2 }}
                    onClick={async () => {
                      await resendConfirmationEmail(formData.email);
                    }}
                  >
                    Отправить письмо повторно
                  </Button>
                )}
              </Alert>
            )}
            
            <Stepper activeStep={formStep} alternativeLabel sx={{ mb: 4, mt: 2 }}>
              <Step>
                <StepLabel>Персональные данные</StepLabel>
              </Step>
              <Step>
                <StepLabel>Контактная информация</StepLabel>
              </Step>
              <Step>
                <StepLabel>Медицинская информация</StepLabel>
              </Step>
            </Stepper>
            
            <Box component="form" noValidate onSubmit={handleSubmit} sx={{ mt: 1 }}>
              {renderStepContent(formStep)}
              
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
                <Button
                  variant="outlined"
                  onClick={handlePrevStep}
                  disabled={formStep === 0 || loading}
                >
                  Назад
                </Button>
                
                {formStep < 2 ? (
                  <Button
                    variant="contained"
                    onClick={handleNextStep}
                    disabled={loading}
                  >
                    Далее
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={loading}
                  >
                    {loading ? <CircularProgress size={24} /> : 'Зарегистрироваться'}
                  </Button>
                )}
              </Box>
              
              <Box sx={{ textAlign: 'center', mt: 2 }}>
                <Link component={RouterLink} to="/login" variant="body2">
                  Уже есть аккаунт? Войти
                </Link>
              </Box>
            </Box>
          </Paper>
        )}
        {step === 2 && (
          <Paper elevation={3} sx={{ padding: 4, width: '100%' }}>
            <Typography component="h1" variant="h5" align="center" gutterBottom>
              Подтверждение регистрации
            </Typography>
            <Alert severity="info" sx={{ mb: 2 }}>
              На ваш email отправлен 6-значный код. Введите его ниже для завершения регистрации.<br/>
              Код действует 20 минут.
            </Alert>
            {serverError && <Alert severity="error" sx={{ mb: 2 }}>{serverError}</Alert>}
            <form onSubmit={handleCodeSubmit}>
              <TextField
                label="Код подтверждения"
                fullWidth
                margin="normal"
                value={code}
                onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                error={!!codeError}
                helperText={codeError}
                disabled={codeLoading}
              />
              <Button type="submit" fullWidth variant="contained" disabled={codeLoading} sx={{ mt: 2 }}>
                {codeLoading ? <CircularProgress size={24} /> : 'Подтвердить'}
              </Button>
            </form>
            <Button
              fullWidth
              variant="text"
              sx={{ mt: 2 }}
              onClick={handleResendCode}
              disabled={resendTimer > 0 || codeLoading}
            >
              {resendTimer > 0 ? `Отправить код повторно (${resendTimer} сек)` : 'Отправить код повторно'}
            </Button>
          </Paper>
        )}
        {step === 3 && (
          <Paper elevation={3} sx={{ padding: 4, width: '100%' }}>
            <Typography component="h1" variant="h5" align="center" gutterBottom>
              Регистрация завершена!
            </Typography>
            <Alert severity="success" sx={{ mt: 2, mb: 2 }}>
              Ваш аккаунт успешно подтверждён. Теперь вы можете войти.
            </Alert>
            <Button
              component={RouterLink}
              to="/login"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
            >
              Перейти к странице входа
            </Button>
          </Paper>
        )}
      </Box>
    </Container>
  );
} 