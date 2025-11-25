import React, { useState, useEffect } from 'react';
import { 
  Paper, 
  Typography, 
  Box, 
  Button, 
  Divider, 
  TextField,
  List,
  ListItem,
  ListItemText,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import jwt_decode from 'jwt-decode';
import { useAuth } from '../context/AuthContext';

/**
 * Компонент для отладки JWT токенов
 * Временный компонент для отладки аутентификации
 */
const TokenDebugger = () => {
  const [accessToken, setAccessToken] = useState('');
  const [refreshToken, setRefreshToken] = useState('');
  const [decodedToken, setDecodedToken] = useState(null);
  const [accessTokenExp, setAccessTokenExp] = useState(null);
  const { currentUser, refreshToken: refreshTokenFn } = useAuth();

  useEffect(() => {
    // Получаем токены из localStorage
    const access = localStorage.getItem('token');
    const refresh = localStorage.getItem('refreshToken');
    
    setAccessToken(access || '');
    setRefreshToken(refresh || '');
    
    if (access) {
      try {
        const decoded = jwt_decode(access);
        setDecodedToken(decoded);
        
        // Расчет времени истечения токена
        if (decoded.exp) {
          const expDate = new Date(decoded.exp * 1000);
          setAccessTokenExp(expDate);
        }
      } catch (error) {
        console.error('Ошибка декодирования токена:', error);
        setDecodedToken(null);
      }
    }
  }, []);

  // Обработчик принудительного обновления токена
  const handleRefreshToken = async () => {
    try {
      await refreshTokenFn();
      
      // Обновляем информацию после обновления токена
      const access = localStorage.getItem('token');
      const refresh = localStorage.getItem('refreshToken');
      
      setAccessToken(access || '');
      setRefreshToken(refresh || '');
      
      if (access) {
        const decoded = jwt_decode(access);
        setDecodedToken(decoded);
        
        if (decoded.exp) {
          const expDate = new Date(decoded.exp * 1000);
          setAccessTokenExp(expDate);
        }
      }
    } catch (error) {
      console.error('Ошибка обновления токена:', error);
    }
  };

  return (
    <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
      <Typography variant="h6" gutterBottom>
        Отладка JWT токенов
      </Typography>
      
      <Divider sx={{ my: 2 }} />
      
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle1" gutterBottom>
          Текущий пользователь
        </Typography>
        {currentUser ? (
          <List dense>
            <ListItem>
              <ListItemText 
                primary="Email" 
                secondary={currentUser.email} 
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="Имя" 
                secondary={`${currentUser.first_name} ${currentUser.last_name}`} 
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="Роль" 
                secondary={currentUser.role} 
              />
            </ListItem>
          </List>
        ) : (
          <Typography color="error">Пользователь не авторизован</Typography>
        )}
      </Box>
      
      <Divider sx={{ my: 2 }} />
      
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle1" gutterBottom>
          Токены
        </Typography>
        
        <Accordion>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography>Access Token</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <TextField
              fullWidth
              multiline
              rows={3}
              value={accessToken || 'Токен отсутствует'}
              InputProps={{ readOnly: true }}
              variant="outlined"
              size="small"
              sx={{ mb: 2 }}
            />
            
            {accessTokenExp && (
              <Typography variant="body2" color={new Date() > accessTokenExp ? 'error' : 'success'}>
                Срок действия: {accessTokenExp.toLocaleString()} 
                ({new Date() > accessTokenExp ? 'истек' : 'действителен'})
              </Typography>
            )}
          </AccordionDetails>
        </Accordion>
        
        <Accordion>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography>Refresh Token</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <TextField
              fullWidth
              multiline
              rows={3}
              value={refreshToken || 'Токен отсутствует'}
              InputProps={{ readOnly: true }}
              variant="outlined"
              size="small"
            />
          </AccordionDetails>
        </Accordion>
        
        <Accordion>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography>Декодированный токен</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <pre style={{ overflow: 'auto', maxHeight: '200px' }}>
              {decodedToken ? JSON.stringify(decodedToken, null, 2) : 'Нет данных'}
            </pre>
          </AccordionDetails>
        </Accordion>
      </Box>
      
      <Box sx={{ mt: 3 }}>
        <Button 
          variant="contained" 
          color="primary" 
          onClick={handleRefreshToken}
          disabled={!refreshToken}
        >
          Обновить токен
        </Button>
      </Box>
    </Paper>
  );
};

export default TokenDebugger; 