import React, { useState, useEffect } from 'react';
import { useNavigate, Link as RouterLink, useLocation } from 'react-router-dom';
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
  FormControl,
  InputLabel,
  OutlinedInput,
  FormHelperText
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import ThemeToggle from '../components/ThemeToggle';
import { useApp } from '../context/AppContext';
import { useState as useReactState } from 'react';
import ResetPassword from './ResetPassword';
import { authService } from '../services';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [checkingPassword, setCheckingPassword] = useState(false);
  const { login, error, loading, currentUser, setError, resendConfirmationEmail } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Определяем URL для перенаправления после входа
  const from = location.state?.from || '/';

  const [showForgot, setShowForgot] = useReactState(false);

  useEffect(() => {
    if (currentUser) {
      navigate(from);
    }
  }, [currentUser, navigate, from]);

  useEffect(() => {
    if (email) setEmailError('');
  }, [email]);

  useEffect(() => {
    if (password) setPasswordError('');
  }, [password]);

  const handleClickShowPassword = () => {
    setShowPassword((show) => !show);
  };

  const handleMouseDownPassword = (event) => {
    event.preventDefault();
  };

  // Проверка email на сервере
  const checkEmailExists = async (email) => {
    try {
      setCheckingEmail(true);
      const res = await axios.post('/api/accounts/check-email/', { email });
      setCheckingEmail(false);
      return res.data.exists;
    } catch (err) {
      setCheckingEmail(false);
      return false;
    }
  };

  // Проверка пароля на сервере
  const checkPasswordValid = async (email, password) => {
    try {
      setCheckingPassword(true);
      const res = await axios.post('/api/accounts/check-password/', { email, password });
      setCheckingPassword(false);
      return res.data.valid;
    } catch (err) {
      setCheckingPassword(false);
      return false;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEmailError('');
    setPasswordError('');
    setError(null);
    let hasError = false;
    if (!email) {
      setEmailError('Пожалуйста, введите email');
      hasError = true;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailError('Пожалуйста, введите корректный email');
      hasError = true;
    }
    if (!password) {
      setPasswordError('Пожалуйста, введите пароль');
      hasError = true;
    }
    if (hasError) return;

    try {
      const success = await login(email, password);
      if (success) {
        // Проверяем роль и первый вход для админа
        const user = await authService.getCurrentUser();
        if (user && user.role === 'admin') {
          const firstLogin = await authService.checkAdminFirstLogin();
          if (firstLogin.is_first_login) {
            navigate('/admin-profile?source=login');
          } else {
            navigate('/admin/doctors');
          }
          return;
        }
        navigate(from);
      } else {
        setShowForgot(true);
        setError({
          title: 'Ошибка входа',
          message: 'Неправильная почта или пароль.'
        });
      }
    } catch (err) {
      setShowForgot(true);
      setError({
        title: 'Ошибка входа',
        message: 'Неправильная почта или пароль.'
      });
    }
  };

  return (
    <Container component="main" maxWidth="xs" sx={{ px: { xs: 0, sm: 2 } }}>
      <ThemeToggle position="absolute" elevated={true} />
      
      <Box
        sx={{
          marginTop: { xs: 4, sm: 8 },
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          minHeight: '100vh',
          justifyContent: { xs: 'flex-start', sm: 'center' },
          px: { xs: 1, sm: 0 },
        }}
      >
        <Paper elevation={3} sx={{
          p: { xs: 2, sm: 4 },
          width: '100%',
          maxWidth: 400,
          boxSizing: 'border-box',
          mt: { xs: 2, sm: 0 },
        }}>
          <Typography component="h1" variant="h5" align="center" gutterBottom>
            Регистратура поликлиники
          </Typography>
          <Typography component="h2" variant="h6" align="center" sx={{ mb: 3 }}>
            Вход в систему
          </Typography>
          {error && !emailError && !passwordError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {typeof error === 'object' && error.title ? (
                <>
                  <strong>{error.title}</strong><br />
                  {error.message}
                  {error.title === 'Аккаунт не активирован' && email && (
                    <Button
                      size="small"
                      sx={{ ml: 2 }}
                      onClick={async () => {
                        await resendConfirmationEmail(email);
                      }}
                    >
                      Отправить письмо повторно
                    </Button>
                  )}
                </>
              ) : (
                error
              )}
            </Alert>
          )}
          <Box component="form" onSubmit={handleSubmit} noValidate sx={{ mt: 1 }}>
            <TextField
              margin="normal"
              required
              fullWidth
              id="email"
              label="Email"
              name="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading || checkingEmail || checkingPassword}
              error={!!emailError}
              helperText={emailError}
              sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}
            />
            <FormControl
              margin="normal"
              required
              fullWidth
              variant="outlined"
              error={!!passwordError}
              disabled={loading || checkingEmail || checkingPassword}
            >
              <InputLabel htmlFor="password">Пароль</InputLabel>
              <OutlinedInput
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                label="Пароль"
                sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}
              />
              <FormHelperText>{passwordError}</FormHelperText>
            </FormControl>
            {showForgot && (
              <Box sx={{ textAlign: 'right', mb: 2 }}>
                <Button variant="text" size="small" onClick={() => navigate('/reset-password')}>Забыли пароль?</Button>
              </Box>
            )}
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2, py: 1.5, fontSize: { xs: '1rem', sm: '1.1rem' } }}
              disabled={loading || checkingEmail || checkingPassword}
            >
              {(loading || checkingEmail || checkingPassword) ? <CircularProgress size={24} /> : 'Войти'}
            </Button>
            <Box sx={{ textAlign: 'center', mt: 2 }}>
              <Link component={RouterLink} to="/register" variant="body2">
                Нет аккаунта? Зарегистрироваться
              </Link>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
} 