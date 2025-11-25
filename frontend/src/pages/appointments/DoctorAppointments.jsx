import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Container, 
  Typography, 
  Paper, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow,
  Button,
  Box,
  CircularProgress,
  Alert,
  Chip,
  TextField,
  Grid,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Tabs,
  Tab,
  useTheme,
  useMediaQuery,
  styled
} from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { format, addDays, startOfWeek, endOfWeek, isWithinInterval, isSameDay, startOfDay, endOfDay } from 'date-fns';
import { ru } from 'date-fns/locale';
import FilterListIcon from '@mui/icons-material/FilterList';
import RefreshIcon from '@mui/icons-material/Refresh';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import EventNoteIcon from '@mui/icons-material/EventNote';
import HistoryIcon from '@mui/icons-material/History';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import TodayIcon from '@mui/icons-material/Today';
import ViewDayIcon from '@mui/icons-material/ViewDay';
import ViewWeekIcon from '@mui/icons-material/ViewWeek';
import LaunchIcon from '@mui/icons-material/Launch';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import LunchDiningIcon from '@mui/icons-material/LunchDining';
import { useAuth } from '../../context/AuthContext';
import { useAppointment } from '../../context/AppointmentContext';
import { useNavigate } from 'react-router-dom';

// Стилизованные компоненты для индикации занятости
const TimeSlotBox = styled(Box)(({ theme, type }) => ({
  padding: theme.spacing(1),
  borderRadius: theme.shape.borderRadius,
  marginBottom: theme.spacing(0.5),
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  ...(type === 'free' && {
    backgroundColor: '#66ff99',
    color: '#006600',
  }),
  ...(type === 'busy' && {
    backgroundColor: '#ff6666',
    color: theme.palette.error.contrastText,
  }),
  ...(type === 'partial' && {
    backgroundColor: theme.palette.warning.light,
    color: theme.palette.warning.contrastText,
  }),
  ...(type === 'break' && {
    backgroundColor: '#ffe5b4',
    color: '#663300',
  }),
  ...(type === 'nonWorking' && {
    backgroundColor: '#f0f0f0',
    color: '#333333'
  }),
}));

/**
 * Компонент для отображения и управления записями врача в виде календаря
 */
const DoctorAppointments = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  
  // Состояния
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('day'); // 'day' или 'week'
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [workTimes, setWorkTimes] = useState([]); // Для хранения графика работы
  const [blackoutDays, setBlackoutDays] = useState([]); // Нерабочие дни
  const [breaks, setBreaks] = useState([]); // Перерывы
  const [isProcessing, setIsProcessing] = useState(false);
  
  const { currentUser } = useAuth();
  const { fetchMyAppointments, confirmAppointment, cancelAppointment, getDoctorWorkTimes } = useAppointment();

  // Функция для получения диапазона отображаемой недели
  const getWeekRange = useCallback(() => {
    const start = startOfWeek(selectedDate, { locale: ru });
    const end = endOfWeek(selectedDate, { locale: ru });
    const days = [];
    
    for (let i = 0; i < 7; i++) {
      days.push(addDays(start, i));
    }
    
    return days;
  }, [selectedDate]);
  
  // Получение записей на прием и расписания работы
  useEffect(() => {
    fetchAppointments();
    fetchWorkTimes();
    fetchBlackoutDays();
  }, [selectedDate, viewMode]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      
      // Определяем параметры запроса в зависимости от режима просмотра
      let params = {};
      
      if (viewMode === 'day') {
        // Форматируем дату для API для дневного режима
        params.date = format(selectedDate, 'yyyy-MM-dd');
      } else if (viewMode === 'week') {
        // Для недельного режима запрашиваем диапазон дат
        const weekStart = startOfWeek(selectedDate, { locale: ru });
        const weekEnd = endOfWeek(selectedDate, { locale: ru });
        params.date__gte = format(weekStart, 'yyyy-MM-dd');
        params.date__lte = format(weekEnd, 'yyyy-MM-dd');
      }
      
      // Получаем записи
      const data = await fetchMyAppointments(params);
      console.log('Appointments data:', data);
      
      // Обработка данных
      const appointmentsData = Array.isArray(data) ? data : (data?.results || []);
      setAppointments(appointmentsData);
      
      // Здесь мы могли бы получить график работы врача
      // В реальном приложении это мог бы быть отдельный API-запрос
      // Пример: const workTimesData = await api.get('/api/appointments/doctor-work-times/');
      
      setError(null);
    } catch (err) {
      console.error('Error fetching appointments:', err);
      setError('Не удалось загрузить записи. Пожалуйста, попробуйте позже.');
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkTimes = async () => {
    try {
      // Вместо запроса profile, используем идентификатор текущего врача
      // Получим его из авторизации или из свойств объекта currentUser
      
      // Временное решение: использовать демо-данные вместо реального запроса,
      // до тех пор пока API на бэкенде не будет реализован
      const mockWorkTimes = [
        { day_of_week: 0, day_name: 'Понедельник', start_time: '09:00:00', end_time: '18:00:00' },
        { day_of_week: 1, day_name: 'Вторник', start_time: '09:00:00', end_time: '18:00:00' },
        { day_of_week: 2, day_name: 'Среда', start_time: '09:00:00', end_time: '18:00:00' },
        { day_of_week: 3, day_name: 'Четверг', start_time: '09:00:00', end_time: '18:00:00' },
        { day_of_week: 4, day_name: 'Пятница', start_time: '09:00:00', end_time: '16:00:00' },
      ];
      
      console.log('Work times data (mock):', mockWorkTimes);
      setWorkTimes(mockWorkTimes);
    } catch (err) {
      console.error('Error fetching work times:', err);
    }
  };

  // Загрузка нерабочих дней
  const fetchBlackoutDays = async () => {
    try {
      // В реальном приложении здесь был бы запрос к API
      // Например: const data = await appointmentService.getBlackoutDays(doctorId);
      
      // Пример локальных данных для демонстрации
      const currentMonth = selectedDate.getMonth();
      const currentYear = selectedDate.getFullYear();
      
      // Генерируем пример выходных дней (все субботы и воскресенья текущего месяца)
      const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
      const blackouts = [];
      
      for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(currentYear, currentMonth, day);
        const dayOfWeek = date.getDay();
        
        // 0 - воскресенье, 6 - суббота
        if (dayOfWeek === 0 || dayOfWeek === 6) {
          blackouts.push({
            date: date,
            type: 'weekend',
            description: dayOfWeek === 0 ? 'Воскресенье' : 'Суббота'
          });
        }
      }
      
      // Добавляем праздники (пример)
      if (currentMonth === 0 && currentYear === 2023) { // Январь 2023
        blackouts.push({
          date: new Date(2023, 0, 1),
          type: 'holiday',
          description: 'Новый год'
        });
        blackouts.push({
          date: new Date(2023, 0, 7),
          type: 'holiday',
          description: 'Рождество'
        });
      }
      
      setBlackoutDays(blackouts);
      
      // Также добавим перерывы (обед и т.д.)
      const defaultBreaks = [
        { startTime: '13:00', endTime: '14:00', type: 'lunch', description: 'Обеденный перерыв' }
      ];
      
      setBreaks(defaultBreaks);
    } catch (err) {
      console.error('Error fetching blackout days:', err);
    }
  };

  // Обработчик смены режима просмотра (день/неделя)
  const handleViewModeChange = (mode) => {
    setViewMode(mode);
  };

  // Навигация по календарю
  const goToNextPeriod = () => {
    setSelectedDate(viewMode === 'day' 
      ? addDays(selectedDate, 1) 
      : addDays(selectedDate, 7)
    );
  };

  const goToPrevPeriod = () => {
    setSelectedDate(viewMode === 'day' 
      ? addDays(selectedDate, -1) 
      : addDays(selectedDate, -7)
    );
  };

  const goToToday = () => {
    setSelectedDate(new Date());
  };

  // Переключение видимости фильтров
  const toggleFilters = () => {
    setShowFilters(!showFilters);
  };

  // Обработчик изменения статусного фильтра
  const handleStatusFilterChange = (event) => {
    setStatusFilter(event.target.value);
  };

  // Диалоги подтверждения/отмены записи
  const handleOpenConfirmDialog = (appointment) => {
    setSelectedAppointment(appointment);
    setConfirmDialogOpen(true);
  };

  const handleOpenCancelDialog = (appointment) => {
    setSelectedAppointment(appointment);
    setCancelDialogOpen(true);
  };

  const handleCloseDialogs = () => {
    setConfirmDialogOpen(false);
    setCancelDialogOpen(false);
    setSelectedAppointment(null);
    setCancelReason('');
  };

  // Подтверждение записи
  const handleConfirmAppointment = async () => {
    if (!selectedAppointment) return;
    
    try {
      await confirmAppointment(selectedAppointment.appointment_id);
      fetchAppointments(); // Обновляем список после подтверждения
      handleCloseDialogs();
    } catch (err) {
      console.error('Error confirming appointment:', err);
      setError('Не удалось подтвердить запись. Пожалуйста, попробуйте позже.');
    }
  };

  // Отмена записи
  const handleCancelAppointment = async () => {
    try {
      setIsProcessing(true);
      await cancelAppointment(selectedAppointment.appointment_id, { reason: cancelReason });
      
      // Обновляем список записей
      fetchAppointments();
      
      addNotification('Запись успешно отменена', 'success');
      handleCloseDialogs();
    } catch (error) {
      console.error('Ошибка при отмене записи:', error);
      addNotification('Не удалось отменить запись', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  // Переход к приему (добавим реализацию)
  const handleGoToAppointment = (appointmentId) => {
    // Перенаправляем на страницу приема пациента
    navigate(`/patient-visit/${appointmentId}`);
  };

  // Фильтрация записей
  const filterAppointments = (date = null) => {
    let filtered = [...appointments];
    
    // Фильтрация по статусу
    if (statusFilter !== 'all') {
      filtered = filtered.filter(app => app.status === statusFilter);
    }
    
    // Фильтрация по дате при необходимости
    if (date) {
      filtered = filtered.filter(app => {
          const appDate = new Date(app.appointment_time);
        return isSameDay(appDate, date);
      });
    }
    
    return filtered;
  };

  // Определение цвета статуса
  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled': return 'success';
      case 'attended': return 'info';
      case 'canceled': return 'error';
      default: return 'default';
    }
  };

  // Перевод статуса на русский
  const getStatusText = (status) => {
    switch (status) {
      case 'scheduled': return 'Запланирован';
      case 'attended': return 'Принят';
      case 'canceled': return 'Отменен';
      default: return status;
    }
  };

  // Форматирование даты и времени
  const formatDateTime = (dateTimeStr) => {
    try {
      const dateTime = new Date(dateTimeStr);
      return format(dateTime, 'dd MMMM yyyy, HH:mm', { locale: ru });
    } catch (e) {
      console.error('Date formatting error:', e);
      return dateTimeStr;
    }
  };

  // Форматирование только времени
  const formatTime = (dateTimeStr) => {
    try {
      const dateTime = new Date(dateTimeStr);
      return format(dateTime, 'HH:mm', { locale: ru });
    } catch (e) {
      console.error('Time formatting error:', e);
      return dateTimeStr;
    }
  };

  // Форматирование только даты
  const formatDate = (dateObj) => {
    try {
      return format(dateObj, 'dd MMMM yyyy', { locale: ru });
    } catch (e) {
      console.error('Date formatting error:', e);
      return String(dateObj);
    }
  };

  // Форматирование дня недели
  const formatDayOfWeek = (dateObj) => {
    try {
      return format(dateObj, 'EEEE', { locale: ru });
    } catch (e) {
      console.error('Day formatting error:', e);
      return String(dateObj);
    }
  };

  // Проверка, является ли день нерабочим
  const isBlackoutDay = useCallback((date) => {
    // Проверяем, воскресенье или суббота
    const dayOfWeek = date.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return true;
    }
    
    // Дополнительно проверяем другие нерабочие дни (праздники и т.д.)
    return blackoutDays.some(blackout => 
      isSameDay(blackout.date, date)
    );
  }, [blackoutDays]);

  // Получение описания нерабочего дня
  const getBlackoutDescription = useCallback((date) => {
    const dayOfWeek = date.getDay();
    
    // Если это выходной день недели
    if (dayOfWeek === 0) {
      return 'Воскресенье';
    } else if (dayOfWeek === 6) {
      return 'Суббота';
    }
    
    // Иначе ищем в массиве нерабочих дней
    const blackout = blackoutDays.find(blackout => isSameDay(blackout.date, date));
    return blackout ? blackout.description : '';
  }, [blackoutDays]);

  // Проверка, попадает ли время в перерыв
  const isBreakTime = useCallback((timeStr) => {
    const time = new Date(`2000-01-01T${timeStr}`);
    
    return breaks.some(breakItem => {
      const breakStart = new Date(`2000-01-01T${breakItem.startTime}`);
      const breakEnd = new Date(`2000-01-01T${breakItem.endTime}`);
      
      return time >= breakStart && time < breakEnd;
    });
  }, [breaks]);

  // Получение описания перерыва для указанного времени
  const getBreakDescription = useCallback((timeStr) => {
    const time = new Date(`2000-01-01T${timeStr}`);
    
    const currentBreak = breaks.find(breakItem => {
      const breakStart = new Date(`2000-01-01T${breakItem.startTime}`);
      const breakEnd = new Date(`2000-01-01T${breakItem.endTime}`);
      
      return time >= breakStart && time < breakEnd;
    });
    
    return currentBreak ? currentBreak.description : '';
  }, [breaks]);

  // Определение загруженности времени
  const getTimeSlotStatus = useCallback((time, date) => {
    // Проверяем, является ли день нерабочим
    if (isBlackoutDay(date)) {
      return { type: 'nonWorking', description: getBlackoutDescription(date) };
    }
    
    // Конвертируем время в строку в формате HH:MM
    const timeStr = typeof time === 'string' ? time : format(time, 'HH:mm');
    
    // Проверяем, является ли время перерывом
    if (isBreakTime(timeStr)) {
      return { type: 'break', description: getBreakDescription(timeStr) };
    }
    
    // Получаем все записи на этот день и время
    const appointmentsAtTime = appointments.filter(app => {
      const appDate = new Date(app.appointment_time);
      const appTimeStr = format(appDate, 'HH:mm');
      
      return isSameDay(appDate, date) && appTimeStr === timeStr;
    });
    
    if (appointmentsAtTime.length === 0) {
      return { type: 'free', description: 'Свободно' };
    } else if (appointmentsAtTime.length === 1) {
      return { type: 'busy', description: 'Занято' };
    } else {
      return { type: 'partial', description: `Занято (${appointmentsAtTime.length} записи)` };
    }
  }, [appointments, isBlackoutDay, getBlackoutDescription, isBreakTime, getBreakDescription]);

  // Генерация временных слотов для дня
  const generateDayTimeSlots = useCallback((date) => {
    if (isBlackoutDay(date)) {
      return [{
        time: 'Выходной день',
        status: { type: 'nonWorking', description: getBlackoutDescription(date) }
      }];
    }
    
    const slots = [];
    let currentTime = new Date();
    currentTime.setHours(9, 0, 0, 0);
    
    while (currentTime.getHours() < 18) {
      const timeStr = format(currentTime, 'HH:mm');
      const status = getTimeSlotStatus(timeStr, date);
      
      slots.push({
        time: timeStr,
        status: status
      });
      
      currentTime = new Date(currentTime.getTime() + 30 * 60000);
    }
    
    return slots;
  }, [getTimeSlotStatus, isBlackoutDay, getBlackoutDescription]);

  // Получаем слоты для текущего дня (для дневного представления)
  const dayTimeSlots = useMemo(() => {
    return generateDayTimeSlots(selectedDate);
  }, [selectedDate, generateDayTimeSlots]);

  if (loading && appointments.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: isMobile ? 1 : 4, mb: isMobile ? 1 : 4, px: isMobile ? 0.5 : 2 }}>
      {/* Заголовок и кнопки управления */}
      <Box sx={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', mb: isMobile ? 2 : 3 }}>
        <Typography variant={isMobile ? 'h6' : 'h4'} component="h1" sx={{ mb: isMobile ? 1 : 0, textAlign: isMobile ? 'center' : 'left' }}>
          Расписание приемов
        </Typography>
        <Box sx={{ display: 'flex', justifyContent: isMobile ? 'center' : 'flex-end', gap: 1, mt: isMobile ? 1 : 0 }}>
          <Tooltip title="Обновить">
            <IconButton onClick={fetchAppointments} disabled={loading} size={isMobile ? 'small' : 'medium'}>
              {loading ? <CircularProgress size={isMobile ? 18 : 24} /> : <RefreshIcon fontSize={isMobile ? 'small' : 'medium'} />}
            </IconButton>
          </Tooltip>
          <Tooltip title="Фильтры">
            <IconButton onClick={toggleFilters} size={isMobile ? 'small' : 'medium'}>
              <FilterListIcon fontSize={isMobile ? 'small' : 'medium'} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Фильтры */}
      {showFilters && (
        <Paper sx={{ p: isMobile ? 1.5 : 2, mb: isMobile ? 2 : 3 }}>
          <Grid container spacing={isMobile ? 1 : 3} alignItems="center">
            <Grid item xs={12} md={4}>
              <FormControl fullWidth size={isMobile ? 'small' : 'medium'}>
                <InputLabel id="status-filter-label">Статус</InputLabel>
                <Select
                  labelId="status-filter-label"
                  id="status-filter"
                  value={statusFilter}
                  label="Статус"
                  onChange={handleStatusFilterChange}
                >
                  <MenuItem value="all">Все статусы</MenuItem>
                  <MenuItem value="SCHEDULED">Запланирован</MenuItem>
                  <MenuItem value="ATTENDED">Завершенные</MenuItem>
                  <MenuItem value="CANCELLED">Отмененные</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={4}>
              <Button 
                variant="outlined" 
                fullWidth 
                size={isMobile ? 'small' : 'medium'}
                onClick={() => {
                  setStatusFilter('all');
                  setSelectedDate(new Date());
                }}
              >
                Сбросить фильтры
              </Button>
            </Grid>
          </Grid>
        </Paper>
      )}

      {/* Элементы управления календарем */}
      <Paper sx={{ p: isMobile ? 1.5 : 2, mb: isMobile ? 2 : 3 }}>
        <Grid container spacing={isMobile ? 1 : 2} alignItems="center">
          <Grid item xs={12} md={6}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: isMobile ? 'center' : 'flex-start' }}>
              <IconButton onClick={goToPrevPeriod} size={isMobile ? 'small' : 'medium'}>
                <NavigateBeforeIcon fontSize={isMobile ? 'small' : 'medium'} />
              </IconButton>
              <Typography variant={isMobile ? 'subtitle1' : 'h6'} sx={{ mx: isMobile ? 1 : 2 }}>
                {viewMode === 'day' ? (
                  formatDate(selectedDate)
                ) : (
                  `${formatDate(startOfWeek(selectedDate, { locale: ru }))} - ${formatDate(endOfWeek(selectedDate, { locale: ru }))}`
                )}
              </Typography>
              <IconButton onClick={goToNextPeriod} size={isMobile ? 'small' : 'medium'}>
                <NavigateNextIcon fontSize={isMobile ? 'small' : 'medium'} />
              </IconButton>
              <IconButton onClick={goToToday} sx={{ ml: 1 }} size={isMobile ? 'small' : 'medium'}>
                <TodayIcon fontSize={isMobile ? 'small' : 'medium'} />
              </IconButton>
            </Box>
          </Grid>
          <Grid item xs={12} md={6}>
            <Box sx={{ display: 'flex', justifyContent: isMobile ? 'center' : 'flex-end', gap: 1 }}>
              <Button 
                variant={viewMode === 'day' ? 'contained' : 'outlined'} 
                startIcon={<ViewDayIcon fontSize={isMobile ? 'small' : 'medium'} />}
                onClick={() => handleViewModeChange('day')}
                size={isMobile ? 'small' : 'medium'}
                sx={{ mr: 1 }}
              >
                День
              </Button>
              <Button 
                variant={viewMode === 'week' ? 'contained' : 'outlined'} 
                startIcon={<ViewWeekIcon fontSize={isMobile ? 'small' : 'medium'} />}
                onClick={() => handleViewModeChange('week')}
                size={isMobile ? 'small' : 'medium'}
              >
                Неделя
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>
      
      {error && (
        <Alert severity="error" sx={{ mb: isMobile ? 2 : 3 }}>
          {error}
        </Alert>
      )}

      {/* Календарь */}
      <Paper sx={{ p: isMobile ? 1.5 : 2, display: 'flex', flexDirection: 'column' }}>
        {viewMode === 'day' ? (
          // Дневное представление
          <Box>
            <Typography variant={isMobile ? 'subtitle1' : 'h5'} sx={{ mb: isMobile ? 1 : 2 }}>
              {formatDayOfWeek(selectedDate)}, {formatDate(selectedDate)}
              {isBlackoutDay(selectedDate) && (
                <Chip 
                  icon={<EventBusyIcon />} 
                  label={getBlackoutDescription(selectedDate)} 
                  sx={{ ml: 2 }}
                  color="default"
                  size="small"
                />
              )}
            </Typography>
            
            {isBlackoutDay(selectedDate) ? (
              <Box sx={{ p: isMobile ? 2 : 3, textAlign: 'center' }}>
                <Typography variant={isMobile ? 'body1' : 'h6'} color="textSecondary">
                  {getBlackoutDescription(selectedDate)} - нерабочий день
                </Typography>
              </Box>
            ) : filterAppointments(selectedDate).length === 0 ? (
              <Box>
                <Box sx={{ p: isMobile ? 2 : 3, textAlign: 'center' }}>
                  <Typography variant={isMobile ? 'body1' : 'h6'} color="textSecondary">
                    На этот день нет записей
                  </Typography>
                </Box>
                
                {/* Отображение сетки времени с индикацией занятости */}
                <Grid container spacing={isMobile ? 1 : 2}>
                  {dayTimeSlots.map((slot, index) => (
                    <Grid item xs={12} sm={6} md={4} key={index}>
                      <TimeSlotBox type={slot.status.type} sx={{ p: isMobile ? 1 : 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          {slot.status.type === 'break' && <LunchDiningIcon sx={{ mr: 1 }} fontSize={isMobile ? 'small' : 'medium'} />}
                          {slot.status.type === 'nonWorking' && <EventBusyIcon sx={{ mr: 1 }} fontSize={isMobile ? 'small' : 'medium'} />}
                          <Typography variant={isMobile ? 'body2' : 'body1'}>{slot.time}</Typography>
                        </Box>
                        <Typography variant={isMobile ? 'caption' : 'body2'}>{slot.status.description}</Typography>
                      </TimeSlotBox>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            ) : (
              isMobile ? (
                <Box>
                  {filterAppointments(selectedDate).map((appointment, idx) => (
                    <Paper key={appointment.appointment_id} sx={{ mb: 1, p: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <Typography variant="subtitle2" fontWeight={600}>{format(new Date(appointment.appointment_time), 'HH:mm')}</Typography>
                        <Chip 
                          label={getStatusText(appointment.status)} 
                          color={getStatusColor(appointment.status)} 
                          size="small" 
                          sx={{ fontWeight: 500 }}
                        />
                      </Box>
                      <Typography variant="body2" fontWeight={500}>
                        {appointment.patient_first_name || appointment.patient_last_name ? `${appointment.patient_last_name || ''} ${appointment.patient_first_name || ''}`.trim() : 'Не указан'}
                      </Typography>
                      <Typography variant="body2">{appointment.appointment_type_name || '—'}</Typography>
                      <Typography variant="body2" color="text.secondary">{appointment.reason || 'Не указана'}</Typography>
                      <Button 
                        variant="outlined" 
                        color="primary" 
                        size="small" 
                        sx={{ alignSelf: 'flex-end', mt: 1 }}
                        startIcon={<LaunchIcon fontSize="small" />}
                        onClick={() => handleGoToAppointment(appointment.appointment_id)}
                      >
                        Перейти
                      </Button>
                    </Paper>
                  ))}
                </Box>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell width="10%" align="center">Время</TableCell>
                        <TableCell width="15%" align="center">Статус</TableCell>
                        <TableCell width="20%">Пациент</TableCell>
                        <TableCell width="15%">Тип приема</TableCell>
                        <TableCell width="20%">Причина визита</TableCell>
                        <TableCell width="10%" align="center">Статус</TableCell>
                        <TableCell width="10%" align="center">Действия</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(() => {
                        const renderedRows = [];
                        let skipSlots = 0;
                        for (let index = 0; index < dayTimeSlots.length; index++) {
                          if (skipSlots > 0) {
                            skipSlots--;
                            continue;
                          }
                          const slot = dayTimeSlots[index];
                          const appointmentsAtTime = filterAppointments(selectedDate).filter(app => {
                            const appTime = format(new Date(app.appointment_time), 'HH:mm');
                            return appTime === slot.time;
                          });

                          // Если это начало перерыва, объединяем все слоты перерыва в одну строку
                          if (slot.status.type === 'break') {
                            // Найти диапазон времени для перерыва
                            let breakStart = slot.time;
                            let breakEnd = slot.time;
                            let breakDescription = slot.status.description;
                            let j = index + 1;
                            while (j < dayTimeSlots.length && dayTimeSlots[j].status.type === 'break') {
                              breakEnd = dayTimeSlots[j].time;
                              j++;
                            }
                            // breakEnd — это последнее время перерыва, нужно прибавить 30 минут
                            const [h, m] = breakEnd.split(':');
                            const endDate = new Date(2000, 0, 1, Number(h), Number(m));
                            endDate.setMinutes(endDate.getMinutes() + 30);
                            const breakEndStr = format(endDate, 'HH:mm');
                            renderedRows.push(
                              <TableRow key={`break-${index}`}
                                sx={{
                                  backgroundColor: '#fff3cd',
                                  borderRadius: 2,
                                  boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
                                  borderBottom: '2px solid #ffe5b4'
                                }}
                              >
                                <TableCell>{`${breakStart}–${breakEndStr}`}</TableCell>
                                <TableCell colSpan={6}>
                                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                                    <LunchDiningIcon sx={{ color: '#b8860b', fontSize: 28 }} />
                                    <Typography variant="h6" sx={{ color: '#b8860b', fontWeight: 600 }}>
                                      {breakDescription}
                                    </Typography>
                                  </Box>
                                </TableCell>
                              </TableRow>
                            );
                            skipSlots = j - index - 1;
                            continue;
                          }

                          // Если это нерабочий день, отображаем специальную строку
                          if (slot.status.type === 'nonWorking') {
                            renderedRows.push(
                              <TableRow key={`slot-${index}`} sx={{ backgroundColor: '#f0f0f0' }}>
                                <TableCell>{slot.time}</TableCell>
                                <TableCell colSpan={6}>
                                  <Box sx={{ display: 'flex', alignItems: 'center', color: '#333333' }}>
                                    <EventBusyIcon sx={{ mr: 1 }} />
                                    <Typography variant="body2">
                                      {slot.status.description}
                                    </Typography>
                                  </Box>
                                </TableCell>
                              </TableRow>
                            );
                            continue;
                          }

                          // Если нет записей на это время, показываем "Свободно"
                          if (appointmentsAtTime.length === 0) {
                            renderedRows.push(
                              <TableRow key={`slot-${index}`}>
                                <TableCell align="center">{slot.time}</TableCell>
                                <TableCell align="center">
                                  <Chip 
                                    label="Свободно"
                                    sx={{ backgroundColor: 'success.main', color: '#006600', fontWeight: 400, fontSize: '0.75rem' }}
                                    size="small"
                                  />
                                </TableCell>
                                <TableCell />
                                <TableCell />
                                <TableCell />
                                <TableCell />
                                <TableCell />
                              </TableRow>
                            );
                            continue;
                          }

                          // Если есть записи, отображаем каждую запись отдельной строкой
                          appointmentsAtTime.forEach((appointment, appIndex) => {
                            renderedRows.push(
                              <TableRow 
                                key={`app-${index}-${appIndex}`}
                                sx={{ backgroundColor: appointmentsAtTime.length > 1 ? 'warning.50' : 'inherit' }}
                              >
                                <TableCell align="center">{slot.time}</TableCell>
                                <TableCell align="center">
                                  <Chip 
                                    label={appointmentsAtTime.length > 1 ? `${appointmentsAtTime.length} записи` : 'Занято'} 
                                    color={appointmentsAtTime.length > 1 ? 'warning' : 'error'}
                                    size="small" 
                                  />
                                </TableCell>
                                <TableCell sx={{ fontWeight: 500 }}>
                                  {appointment.patient_first_name || appointment.patient_last_name ? `${appointment.patient_last_name || ''} ${appointment.patient_first_name || ''}`.trim() : 'Не указан'}
                                </TableCell>
                                <TableCell>
                                  {appointment.appointment_type_name || '—'}
                                </TableCell>
                                <TableCell sx={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {appointment.reason || 'Не указана'}
                                </TableCell>
                                <TableCell align="center">
                                  <Chip 
                                    label={getStatusText(appointment.status)} 
                                    color={getStatusColor(appointment.status)} 
                                    size="small" 
                                    sx={{ fontWeight: 500 }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <Button 
                                    variant="outlined" 
                                    color="primary" 
                                    size="small" 
                                    sx={{ ml: 1 }}
                                    startIcon={<LaunchIcon />}
                                    onClick={() => handleGoToAppointment(appointment.appointment_id)}
                                  >
                                    Перейти
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          });
                        }
                        return renderedRows;
                      })()}
                    </TableBody>
                  </Table>
                </TableContainer>
              )
            )}
          </Box>
        ) : (
          // Недельное представление
          <Box>
            <Grid container spacing={isMobile ? 1 : 2}>
              {/* Заголовок с днями недели */}
              {getWeekRange().map((day, index) => (
                <Grid item xs={12} key={`day-header-${index}`}> 
                  <Paper 
                    sx={{ 
                      p: isMobile ? 1 : 2, 
                      mb: isMobile ? 1 : 2, 
                      backgroundColor: isBlackoutDay(day)
                        ? '#f0f0f0'
                        : isSameDay(day, new Date())
                          ? theme.palette.primary.light
                          : 'transparent',
                      color: isBlackoutDay(day)
                        ? '#333333'
                        : isSameDay(day, new Date())
                          ? theme.palette.primary.contrastText
                          : 'inherit',
                      fontWeight: isSameDay(day, new Date()) ? 'bold' : 'normal',
                      cursor: 'pointer',
                      opacity: isBlackoutDay(day) ? 0.8 : 1
                    }}
                    onClick={() => {
                      setSelectedDate(day);
                      setViewMode('day');
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Typography variant={isMobile ? 'body1' : 'subtitle1'}>
                        {formatDayOfWeek(day)}, {format(day, 'dd.MM', { locale: ru })}
                      </Typography>
                      {isBlackoutDay(day) && (
                        <Chip 
                          icon={<EventBusyIcon />} 
                          label={getBlackoutDescription(day)} 
                          size="small" 
                          sx={{ ml: 1, backgroundColor: '#333333', color: '#f0f0f0' }}
                        />
                      )}
                    </Box>
                    <Box sx={{ mt: 1 }}>
                      {isBlackoutDay(day) ? (
                        <Typography variant="body2" color="#333333" sx={{ fontStyle: 'italic' }}>
                          Нерабочий день
                        </Typography>
                      ) : filterAppointments(day).length === 0 ? (
                        <Typography variant="body2" color="textSecondary">
                          Нет записей
                        </Typography>
                      ) : (
                        isMobile ? (
                          <Box>
                            {filterAppointments(day)
                              .sort((a, b) => new Date(a.appointment_time) - new Date(b.appointment_time))
                              .map((appointment) => {
                                const appointmentTime = format(new Date(appointment.appointment_time), 'HH:mm');
                                const timeStatus = getTimeSlotStatus(appointmentTime, day);
                                return (
                                  <Paper key={appointment.appointment_id} sx={{ mb: 1, p: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5, backgroundColor: timeStatus.type === 'break' ? 'grey.100' : timeStatus.type === 'partial' ? 'warning.50' : 'inherit' }}>
                                    <Box display="flex" alignItems="center" gap={1}>
                                      <Typography variant="subtitle2" fontWeight={600}>{appointmentTime}</Typography>
                                      <Chip 
                                        label={getStatusText(appointment.status)} 
                                        color={getStatusColor(appointment.status)} 
                                        size="small" 
                                        sx={{ fontWeight: 500 }}
                                      />
                                    </Box>
                                    <Typography variant="body2" fontWeight={500}>
                                      {appointment.patient_first_name || appointment.patient_last_name ? `${appointment.patient_last_name || ''} ${appointment.patient_first_name || ''}`.trim() : 'Не указан'}
                                    </Typography>
                                    <Typography variant="body2">{appointment.appointment_type_name || '—'}</Typography>
                                    <Typography variant="body2" color="text.secondary">{appointment.reason || 'Не указана'}</Typography>
                                    <Button 
                                      variant="outlined"
                                      color="primary" 
                                      size="small"
                                      sx={{ alignSelf: 'flex-end', mt: 1 }}
                                      startIcon={<LaunchIcon fontSize="small" />}
                                      onClick={() => handleGoToAppointment(appointment.appointment_id)}
                                    >
                                      К приему
                                    </Button>
                                  </Paper>
                                );
                              })}
                          </Box>
                        ) : (
                          <TableContainer component={Paper} variant="outlined">
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell width="15%" align="center">Время</TableCell>
                                  <TableCell width="20%">Тип приема</TableCell>
                                  <TableCell width="25%">Пациент</TableCell>
                                  <TableCell width="20%">Причина</TableCell>
                                  <TableCell width="20%" align="center">Действия</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {filterAppointments(day)
                                  .sort((a, b) => new Date(a.appointment_time) - new Date(b.appointment_time))
                                  .map((appointment) => {
                                    const appointmentTime = format(new Date(appointment.appointment_time), 'HH:mm');
                                    const timeStatus = getTimeSlotStatus(appointmentTime, day);
                                    return (
                                      <TableRow 
                                        key={appointment.appointment_id}
                                        sx={{
                                          backgroundColor: 
                                            timeStatus.type === 'break' 
                                              ? 'grey.100' 
                                              : timeStatus.type === 'partial'
                                                ? 'warning.50'
                                                : 'inherit'
                                        }}
                                      >
                                        <TableCell align="center">
                                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            {timeStatus.type === 'break' && <LunchDiningIcon fontSize="small" sx={{ mr: 0.5 }} />}
                                            {appointmentTime}
                                          </Box>
                                        </TableCell>
                                        <TableCell>
                                          {appointment.appointment_type_name || '—'}
                                        </TableCell>
                                        <TableCell sx={{ fontWeight: 500 }}>
                                          {appointment.patient_first_name || appointment.patient_last_name ? `${appointment.patient_last_name || ''} ${appointment.patient_first_name || ''}`.trim() : 'Не указан'}
                                        </TableCell>
                                        <TableCell sx={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                          {appointment.reason || 'Не указана'}
                                        </TableCell>
                                        <TableCell align="center">
                                          <Button 
                                            variant="outlined"
                                            color="primary" 
                                            size="small"
                                            startIcon={<LaunchIcon />}
                                            onClick={() => handleGoToAppointment(appointment.appointment_id)}
                                          >
                                            К приему
                                          </Button>
                                        </TableCell>
                                      </TableRow>
                                    );
                                  })}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        )
                      )}
                    </Box>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}
      </Paper>

      {/* Диалог подтверждения записи */}
      <Dialog open={confirmDialogOpen} onClose={handleCloseDialogs}>
        <DialogTitle>Подтверждение записи</DialogTitle>
        <DialogContent>
          <Typography>
            Вы уверены, что хотите подтвердить запись на прием?
          </Typography>
          {selectedAppointment && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2">Детали записи:</Typography>
              <Typography variant="body2">
                Пациент: {selectedAppointment?.patient_last_name || ''} {selectedAppointment?.patient_first_name || ''}
              </Typography>
              <Typography variant="body2">
                Дата и время: {formatDateTime(selectedAppointment.appointment_time)}
              </Typography>
              <Typography variant="body2">
                Причина: {selectedAppointment.reason || 'Не указана'}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialogs}>Отмена</Button>
          <Button 
            onClick={handleConfirmAppointment} 
            variant="contained" 
            color="primary"
          >
            Подтвердить
          </Button>
        </DialogActions>
      </Dialog>

      {/* Диалог отмены записи */}
      <Dialog open={cancelDialogOpen} onClose={handleCloseDialogs}>
        <DialogTitle>Отмена записи</DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            Вы уверены, что хотите отменить запись на прием?
          </Typography>
          {selectedAppointment && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2">Детали записи:</Typography>
              <Typography variant="body2">
                Пациент: {selectedAppointment?.patient_last_name || ''} {selectedAppointment?.patient_first_name || ''}
              </Typography>
              <Typography variant="body2">
                Дата и время: {formatDateTime(selectedAppointment.appointment_time)}
              </Typography>
            </Box>
          )}
          <TextField
            label="Причина отмены"
            fullWidth
            multiline
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialogs}>Отмена</Button>
          <Button 
            onClick={handleCancelAppointment} 
            variant="contained" 
            color="error"
          >
            Отменить запись
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default DoctorAppointments; 