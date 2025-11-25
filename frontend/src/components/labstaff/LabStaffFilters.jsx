import React, { useState, useEffect } from 'react';
import { 
  TextField,
  Box,
  CircularProgress,
  Alert,
  Typography,
  Grid,
  Button,
  Paper,
  useMediaQuery
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import api from '../../services/api';

/**
 * Компонент для фильтрации лаборантов по ФИО
 * @param {Object} props
 * @param {Function} props.onLabStaffLoaded - Функция обратного вызова при загрузке лаборантов
 * @param {boolean} props.compact - Компактный режим отображения (без бумажного контейнера)
 */
const LabStaffFilters = ({ 
  onLabStaffLoaded,
  compact = false
}) => {
  const [loading, setLoading] = useState(false);
  const [nameFilter, setNameFilter] = useState('');
  const [labStaff, setLabStaff] = useState([]);
  const [error, setError] = useState(null);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // Загрузка лаборантов из API
  const fetchLabStaff = async (searchQuery = '') => {
    setLoading(true);
    setError(null);
    try {
      // 1. Получаем всех пользователей с ролью lab_staff
      const response = await api.get('/api/accounts/staff-users/', {
        params: {
          role: 'lab_staff',
          search: searchQuery
        }
      });
      
      const data = response.data;
      let staffList = [];
      
      if (Array.isArray(data)) {
        // Фильтруем результаты, оставляем только пользователей с ролью lab_staff
        staffList = data.filter(user => user.role === 'lab_staff');
      } else if (data && data.results && Array.isArray(data.results)) {
        staffList = data.results.filter(user => user.role === 'lab_staff');
      }
      
      // 2. Получаем дополнительную информацию о лаборантах из профилей
      try {
        const labStaffProfilesResponse = await api.get('/api/accounts/lab-staff/');
        const labStaffProfilesData = labStaffProfilesResponse.data;
        const labStaffProfiles = Array.isArray(labStaffProfilesData) ? labStaffProfilesData : (Array.isArray(labStaffProfilesData.results) ? labStaffProfilesData.results : []);
        // Создаем карту профилей по user_id для быстрого доступа
        const profilesMap = {};
        labStaffProfiles.forEach(profile => {
          if (profile.user) {
            profilesMap[profile.user] = profile;
          }
        });
        // Объединяем данные
        staffList = staffList.map(staff => {
          const profile = profilesMap[staff.user_id];
          if (profile) {
            return {
              ...staff,
              experience_years: profile.experience_years || staff.experience_years || 0,
              education: profile.education || staff.education || '',
              additional_info: profile.additional_info || staff.additional_info || ''
            };
          }
          return staff;
        });
      } catch (profileError) {
        console.error('Ошибка при загрузке профилей лаборантов:', profileError);
        // Продолжаем работу с основными данными, если не удалось получить профили
      }
      
      setLabStaff(staffList);
      
      // Уведомляем родительский компонент
      if (onLabStaffLoaded) {
        onLabStaffLoaded(staffList);
      }
    } catch (error) {
      console.error('Ошибка при загрузке лаборантов:', error);
      setError('Ошибка при загрузке данных лаборантов');
    } finally {
      setLoading(false);
    }
  };

  // При первой загрузке получаем всех лаборантов
  useEffect(() => {
    fetchLabStaff();
  }, []);

  // Обработчик изменения поля поиска
  const handleNameFilterChange = (e) => {
    setNameFilter(e.target.value);
  };

  // Обработчик нажатия на кнопку поиска
  const handleSearch = () => {
    fetchLabStaff(nameFilter);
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
      <Grid container spacing={isMobile ? 1 : 2} alignItems="center" direction={isMobile ? 'column' : 'row'}>
        <Grid item xs={12} sm={8}>
          <TextField
            fullWidth
            label="Поиск по ФИО"
            variant="outlined"
            value={nameFilter}
            onChange={handleNameFilterChange}
            onKeyPress={handleKeyPress}
            placeholder="Введите фамилию, имя или отчество"
            size={isMobile ? 'small' : 'medium'}
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <Button 
            variant="contained" 
            color="primary" 
            onClick={handleSearch}
            fullWidth
            disabled={loading}
            size={isMobile ? 'small' : 'medium'}
            sx={{ mt: isMobile ? 1 : 0 }}
          >
            {loading ? <CircularProgress size={isMobile ? 18 : 24} /> : 'Поиск'}
          </Button>
        </Grid>
      </Grid>
    </>
  );

  if (compact) {
    return filterContent;
  }

  return (
    <Paper elevation={2} sx={{ p: isMobile ? 1.2 : 2, mb: isMobile ? 2 : 3 }}>
      <Typography variant={isMobile ? 'subtitle1' : 'h6'} gutterBottom>
        Фильтры поиска
      </Typography>
      {filterContent}
    </Paper>
  );
};

export default LabStaffFilters; 