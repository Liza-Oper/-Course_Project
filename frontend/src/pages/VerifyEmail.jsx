import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import { 
  Container, 
  Paper, 
  Typography, 
  Box, 
  Button, 
  CircularProgress, 
  Alert
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import authService from '../services/authService';
import ThemeToggle from '../components/ThemeToggle';

export default function VerifyEmail() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [verifying, setVerifying] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const { currentUser } = useAuth();
  const { addNotification } = useApp();

  useEffect(() => {
    // Если пользователь уже авторизован, ему не нужно подтверждать почту
    if (currentUser && currentUser.is_verified) {
      navigate('/');
      return;
    }

    // Верификация токена
    const verifyEmail = async () => {
      try {
        setVerifying(true);
        await authService.verifyEmail(token);
        setSuccess(true);
        
        if (addNotification) {
          addNotification('Email успешно подтвержден! Теперь вы можете войти.', 'success');
        }
      } catch (err) {
        console.error('Ошибка верификации email:', err);
        setError(err.response?.data?.detail || 'Произошла ошибка при подтверждении email.');
      } finally {
        setVerifying(false);
      }
    };

    if (token) {
      verifyEmail();
    } else {
      setVerifying(false);
      setError('Отсутствует токен для подтверждения');
    }
  }, [token, navigate, addNotification, currentUser]);

  return (
    <Container maxWidth="sm">
      <ThemeToggle position="absolute" elevated={true} />
      
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Paper elevation={3} sx={{ padding: 4, width: '100%' }}>
          <Typography component="h1" variant="h5" align="center" gutterBottom>
            Подтверждение Email
          </Typography>
          
          <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {verifying ? (
              <>
                <CircularProgress size={60} thickness={4} sx={{ mb: 3 }} />
                <Typography>Проверяем ваш email...</Typography>
              </>
            ) : success ? (
              <>
                <Alert severity="success" sx={{ width: '100%', mb: 3 }}>
                  Ваш email успешно подтвержден!
                </Alert>
                <Typography paragraph>
                  Теперь вы можете войти в систему, используя ваш email и пароль.
                </Typography>
                <Button 
                  component={RouterLink} 
                  to="/login" 
                  variant="contained" 
                  color="primary" 
                  sx={{ mt: 2 }}
                >
                  Перейти на страницу входа
                </Button>
              </>
            ) : (
              <>
                <Alert severity="error" sx={{ width: '100%', mb: 3 }}>
                  {error || 'Не удалось подтвердить email'}
                </Alert>
                <Typography paragraph>
                  Возможно, ссылка недействительна или срок её действия истек. 
                  Пожалуйста, попробуйте зарегистрироваться еще раз или обратитесь в поддержку.
                </Typography>
                <Button 
                  component={RouterLink} 
                  to="/register" 
                  variant="contained" 
                  color="primary" 
                  sx={{ mt: 2 }}
                >
                  Вернуться к регистрации
                </Button>
              </>
            )}
          </Box>
        </Paper>
      </Box>
    </Container>
  );
} 