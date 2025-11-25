import React, { useState, useEffect } from 'react';
import { 
  TextField,
  Box,
  CircularProgress,
  Alert,
  Typography,
  Grid,
  Button,
  Paper
} from '@mui/material';
import api from '../../services/api';

/**
 * Компонент для фильтрации регистраторов по ФИО
 * @param {Object} props
 * @param {Function} props.onRegistrarsLoaded - Функция обратного вызова при загрузке регистраторов
 * @param {boolean} props.compact - Компактный режим отображения (без бумажного контейнера)
 */
const RegistrarFilters = ({ 
  onRegistrarsLoaded,
  compact = false
}) => {
  const [loading, setLoading] = useState(false);
  const [nameFilter, setNameFilter] = useState('');
  const [registrars, setRegistrars] = useState([]);
  const [error, setError] = useState(null);

  // Загрузка регистраторов из API
  const fetchRegistrars = async (searchQuery = '') => {
    setLoading(true);
    setError(null);
    try {
      // Получаем всех пользователей с ролью registrar
      const response = await api.get('/api/accounts/staff-users/', {
        params: {
          role: 'registrar',
          search: searchQuery
        }
      });
      
      const data = response.data;
      let staffList = [];
      
      if (Array.isArray(data)) {
        // Фильтруем результаты, оставляем только пользователей с ролью registrar
        staffList = data.filter(user => user.role === 'registrar');
      } else if (data && data.results && Array.isArray(data.results)) {
        staffList = data.results.filter(user => user.role === 'registrar');
      }
      
      setRegistrars(staffList);
      
      // Уведомляем родительский компонент
      if (onRegistrarsLoaded) {
        onRegistrarsLoaded(staffList);
      }
    } catch (error) {
      console.error('Ошибка при загрузке регистраторов:', error);
      setError('Ошибка при загрузке данных регистраторов');
    } finally {
      setLoading(false);
    }
  };

  // При первой загрузке получаем всех регистраторов
  useEffect(() => {
    fetchRegistrars();
  }, []);

  // Обработчик изменения поля поиска
  const handleNameFilterChange = (e) => {
    setNameFilter(e.target.value);
  };

  // Обработчик нажатия на кнопку поиска
  const handleSearch = () => {
    fetchRegistrars(nameFilter);
  };

  // Обработчик нажатия на Enter в поле поиска
  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const filterContent = (
    <>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      <Grid container spacing={2} alignItems="center">
        <Grid item xs={12} sm={8}>
          <TextField
            fullWidth
            label="Поиск по ФИО"
            variant="outlined"
            value={nameFilter}
            onChange={handleNameFilterChange}
            onKeyPress={handleKeyPress}
            placeholder="Введите фамилию, имя или отчество"
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <Button 
            variant="contained" 
            color="primary" 
            onClick={handleSearch}
            fullWidth
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Поиск'}
          </Button>
        </Grid>
      </Grid>
    </>
  );

  if (compact) {
    return filterContent;
  }

  return (
    <Paper elevation={2} sx={{ p: 2, mb: 3 }}>
      <Typography variant="h6" gutterBottom>
        Фильтры поиска
      </Typography>
      {filterContent}
    </Paper>
  );
};

export default RegistrarFilters; 