import React, { useState } from 'react';
import { Box, Button, TextField, Typography, Paper, CircularProgress, Alert } from '@mui/material';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

export default function ResetPassword() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const navigate = useNavigate();

  // Шаг 1: Ввод почты
  const handleSendEmail = async (e) => {
    e.preventDefault();
    setEmailError('');
    setServerError('');
    if (!email) {
      setEmailError('Пожалуйста, введите email');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailError('Пожалуйста, введите корректный email');
      return;
    }
    setLoading(true);
    try {
      await axios.post('/api/accounts/password-reset/request/', { email });
      setStep(2);
    } catch (err) {
      setServerError('Не удалось отправить код. Проверьте email.');
    } finally {
      setLoading(false);
    }
  };

  // Шаг 2: Ввод кода
  const handleCheckCode = async (e) => {
    e.preventDefault();
    setCodeError('');
    setServerError('');
    if (!code || code.length !== 6) {
      setCodeError('Введите 6-значный код');
      return;
    }
    setLoading(true);
    try {
      // Проверяем код через отдельный API запрос
      await axios.post('/api/accounts/verify-reset-code/', {
        email: email,
        token: code
      });
      setStep(3);
    } catch (err) {
      setCodeError('Неверный код. Попробуйте ещё раз.');
      setServerError('Не удалось проверить код. Возможно, он истёк или неверный.');
    } finally {
      setLoading(false);
    }
  };

  // Шаг 3: Сброс пароля
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setServerError('');
    if (!password || !password2) {
      setPasswordError('Заполните оба поля');
      return;
    }
    if (password !== password2) {
      setPasswordError('Пароли не совпадают');
      return;
    }
    if (password.length < 6) {
      setPasswordError('Пароль должен быть не менее 6 символов');
      return;
    }
    setLoading(true);
    try {
      await axios.post('/api/accounts/password-reset/confirm/', {
        token: code,
        password,
        password_confirm: password2
      });
      setSuccess('Пароль успешно изменён! Теперь вы можете войти.');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setServerError('Ошибка сброса пароля. Попробуйте ещё раз.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
      <Paper sx={{ p: 4, width: 400, maxWidth: '90%' }}>
        <Typography variant="h5" align="center" gutterBottom>Сброс пароля</Typography>
        {serverError && <Alert severity="error" sx={{ mb: 2 }}>{serverError}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
        {step === 1 && (
          <form onSubmit={handleSendEmail}>
            <TextField
              label="Email"
              fullWidth
              margin="normal"
              value={email}
              onChange={e => setEmail(e.target.value)}
              error={!!emailError}
              helperText={emailError}
              disabled={loading}
            />
            <Button type="submit" fullWidth variant="contained" disabled={loading} sx={{ mt: 2 }}>
              {loading ? <CircularProgress size={24} /> : 'Отправить код'}
            </Button>
          </form>
        )}
        {step === 2 && (
          <form onSubmit={handleCheckCode}>
            <Typography sx={{ mb: 2 }}>На вашу почту отправлен 6-значный код подтверждения.</Typography>
            <TextField
              label="Код подтверждения"
              fullWidth
              margin="normal"
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              error={!!codeError}
              helperText={codeError}
              disabled={loading}
            />
            <Button type="submit" fullWidth variant="contained" disabled={loading} sx={{ mt: 2 }}>
              {loading ? <CircularProgress size={24} /> : 'Проверить код'}
            </Button>
          </form>
        )}
        {step === 3 && (
          <form onSubmit={handleResetPassword}>
            <TextField
              label="Новый пароль"
              type="password"
              fullWidth
              margin="normal"
              value={password}
              onChange={e => setPassword(e.target.value)}
              disabled={loading}
            />
            <TextField
              label="Повторите пароль"
              type="password"
              fullWidth
              margin="normal"
              value={password2}
              onChange={e => setPassword2(e.target.value)}
              error={!!passwordError}
              helperText={passwordError}
              disabled={loading}
            />
            <Button type="submit" fullWidth variant="contained" disabled={loading} sx={{ mt: 2 }}>
              {loading ? <CircularProgress size={24} /> : 'Сбросить пароль'}
            </Button>
          </form>
        )}
      </Paper>
    </Box>
  );
} 