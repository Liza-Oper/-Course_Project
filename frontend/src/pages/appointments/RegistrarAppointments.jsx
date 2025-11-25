import React, { useState, useEffect } from 'react';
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
  DialogContentText,
  DialogActions,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Tab,
  Tabs,
  Autocomplete
} from '@mui/material';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import FilterListIcon from '@mui/icons-material/FilterList';
import RefreshIcon from '@mui/icons-material/Refresh';
import AddIcon from '@mui/icons-material/Add';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import EventNoteIcon from '@mui/icons-material/EventNote';
import AssignmentIcon from '@mui/icons-material/Assignment';
import { useAuth } from '../../context/AuthContext';
import { useAppointment } from '../../context/AppointmentContext';
import { useLocation } from 'react-router-dom';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import EventIcon from '@mui/icons-material/Event';
import darkTextFieldStyles from '../../theme/darkTextFieldStyles';

/**
 * Компонент для управления записями на прием регистратором
 */
const RegistrarAppointments = () => {
  const location = useLocation();
  const { state } = location;
  
  // Инициализация фильтров на основе параметров, переданных при переходе
  const initialStatusFilter = state?.defaultFilter || 'all';
  const initialTab = typeof state?.activeTab === 'number' ? state.activeTab : 0;
  const [activeTab, setActiveTab] = useState(initialTab);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showFilters, setShowFilters] = useState(state?.fromNotification || false);
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [doctorFilter, setDoctorFilter] = useState(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  
  // Состояние для показа алерта о переходе из уведомлений
  const [showNotificationAlert, setShowNotificationAlert] = useState(!!state?.fromNotification);
  
  // Новая запись
  const [newAppointment, setNewAppointment] = useState({
    patient: null,
    doctor: null,
    date: new Date(),
    time: '',
    reason: '',
    comment: '',
    appointment_type: null
  });
  
  const [patients, setPatients] = useState([]);
  const [appointmentTypes, setAppointmentTypes] = useState([]);
  
  const { currentUser } = useAuth();
  const { 
    fetchAppointments: fetchAppointmentsFromContext, 
    getDoctors, 
    getPatients,
    createAppointment,
    confirmAppointment, 
    cancelAppointment,
    getAppointmentTypes
  } = useAppointment();

  useEffect(() => {
    if (state?.fromNotification) {
      setShowNotificationAlert(true);
      const timeout = setTimeout(() => setShowNotificationAlert(false), state?.autoHideAlert || 5000);
      return () => clearTimeout(timeout);
    }
  }, [state?.fromNotification, state?.autoHideAlert]);

  // Загрузка записей с учетом параметров фильтрации
  useEffect(() => {
    fetchAppointments();
  }, [selectedDate, statusFilter, doctorFilter, fetchAppointmentsFromContext, activeTab]);

  // Загрузка врачей и пациентов
  useEffect(() => {
    const fetchDoctorsAndPatients = async () => {
      try {
        // Загрузка списка врачей
        const doctorsData = await getDoctors();
        const doctorsList = Array.isArray(doctorsData) 
          ? doctorsData 
          : (doctorsData?.results || []);
        setDoctors(doctorsList);
        
        // Загрузка списка пациентов
        const patientsData = await getPatients();
        const patientsList = Array.isArray(patientsData) 
          ? patientsData 
          : (patientsData?.results || []);
        setPatients(patientsList);
        
        // Загрузка типов приемов
        const typesData = await getAppointmentTypes();
        const typesList = Array.isArray(typesData) 
          ? typesData 
          : (typesData?.results || []);
        setAppointmentTypes(typesList);
        console.log('Типы приемов загружены:', typesList);
        
      } catch (err) {
        console.error('Ошибка загрузки данных:', err);
      }
    };
    
    fetchDoctorsAndPatients();
  }, [getDoctors, getPatients, getAppointmentTypes]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const params = {};
      const today = format(new Date(), 'yyyy-MM-dd');

      if (activeTab === 0) { // Сегодня
        params.date = today;
        params.status = 'scheduled';
      } else if (activeTab === 1) { // Запланированные
        params.status = 'scheduled';
        params.date__gt = today; // Требуется поддержка на бэкенде
      } else if (activeTab === 2) { // Все записи
        // никаких фильтров по дате и статусу
      } else if (activeTab === 3) { // Заявки на прием
        params.status = 'pending';
        // никаких фильтров по дате
      }

      if (doctorFilter) {
        params.doctor_id = doctorFilter.id || doctorFilter.user_id;
      }

      // Логируем параметры запроса
      console.log('[fetchAppointments] activeTab:', activeTab);
      switch (activeTab) {
        case 0:
          console.log('[fetchAppointments] Вкладка: Сегодня');
          break;
        case 1:
          console.log('[fetchAppointments] Вкладка: Запланированные');
          break;
        case 2:
          console.log('[fetchAppointments] Вкладка: Все записи');
          break;
        case 3:
          console.log('[fetchAppointments] Вкладка: Заявки на прием');
          break;
        default:
          console.log('[fetchAppointments] Вкладка: Неизвестно');
      }
      console.log('[fetchAppointments] params:', params);

      // Для отладки: формируем query string
      const queryString = Object.keys(params)
        .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
        .join('&');
      console.log('[fetchAppointments] query string:', queryString);

      const data = await fetchAppointmentsFromContext(params);
      console.log('Appointments data:', data);
      let appointmentsData = [];
      if (data && data.results) {
        appointmentsData = Array.isArray(data.results) ? data.results : [];
        console.log('Processed appointments from results:', appointmentsData.length);
      } else if (Array.isArray(data)) {
        appointmentsData = data;
        console.log('Processed appointments from array:', appointmentsData.length);
      } else {
        console.warn('Неожиданный формат данных:', data);
        appointmentsData = [];
      }
      setAppointments(appointmentsData);
      setError(null);
    } catch (err) {
      console.error('Error fetching appointments:', err);
      setError('Не удалось загрузить записи. Пожалуйста, попробуйте позже.');
    } finally {
      setLoading(false);
    }
  };

  // Обработчик смены вкладки
  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    // Для отладки
    console.log('[handleTabChange] Новый activeTab:', newValue);
  };

  // Обработчик выбора даты
  const handleDateChange = (date) => {
    setSelectedDate(date);
  };

  // Переключение видимости фильтров
  const toggleFilters = () => {
    setShowFilters(!showFilters);
  };

  // Обработчик изменения статусного фильтра
  const handleStatusFilterChange = (event) => {
    setStatusFilter(event.target.value);
  };

  // Обработчик изменения фильтра врача
  const handleDoctorFilterChange = (event, newValue) => {
    setDoctorFilter(newValue);
  };

  // Сброс фильтров
  const handleResetFilters = () => {
    setStatusFilter('all');
    setDoctorFilter(null);
    setSelectedDate(new Date());
  };

  // Открытие диалога создания записи
  const handleOpenCreateDialog = () => {
    setCreateDialogOpen(true);
  };

  // Открытие диалога подтверждения записи
  const handleOpenConfirmDialog = (appointment) => {
    setSelectedAppointment(appointment);
    setConfirmDialogOpen(true);
  };

  // Открытие диалога отмены записи
  const handleOpenCancelDialog = (appointment) => {
    setSelectedAppointment(appointment);
    setCancelDialogOpen(true);
  };

  // Открытие диалога с подробной информацией
  const handleOpenDetailsDialog = (appointment) => {
    setSelectedAppointment(appointment);
    setDetailsDialogOpen(true);
  };

  // Закрытие диалогов
  const handleCloseDialogs = () => {
    setCreateDialogOpen(false);
    setConfirmDialogOpen(false);
    setCancelDialogOpen(false);
    setDetailsDialogOpen(false);
    setSelectedAppointment(null);
    setCancelReason('');
    // Сброс данных новой записи
    setNewAppointment({
      patient: null,
      doctor: null,
      date: new Date(),
      time: '',
      reason: '',
      comment: '',
      appointment_type: null
    });
  };

  // Изменение данных новой записи
  const handleNewAppointmentChange = (field, value) => {
    setNewAppointment({
      ...newAppointment,
      [field]: value
    });
  };

  // Создание новой записи
  const handleCreateAppointment = async () => {
    try {
      // Проверка заполнения обязательных полей
      if (!newAppointment.patient || !newAppointment.doctor || !newAppointment.date || !newAppointment.time) {
        setError('Пожалуйста, заполните все обязательные поля');
        return;
      }
      
      // Формирование данных для API
      const appointmentData = {
        patient_id: newAppointment.patient.id || newAppointment.patient.user_id,
        doctor_id: newAppointment.doctor.id || newAppointment.doctor.user_id,
        appointment_time: format(newAppointment.date, 'yyyy-MM-dd') + 'T' + newAppointment.time,
        reason: newAppointment.reason || 'Консультация',
        comment: newAppointment.comment || '',
        appointment_type: newAppointment.appointment_type?.id
      };
      
      console.log('Отправка данных записи:', appointmentData);
      
      // Отправка запроса на создание записи
      await createAppointment(appointmentData);
      
      // Обновление списка записей
      fetchAppointments();
      
      // Закрытие диалога
      handleCloseDialogs();
    } catch (err) {
      console.error('Error creating appointment:', err);
      setError('Не удалось создать запись. Пожалуйста, проверьте введенные данные.');
    }
  };

  // Подтверждение записи
  const handleConfirmAppointment = async (appointment) => {
    console.log('[RegistrarAppointments] handleConfirmAppointment вызван, appointment:', appointment);
    if (!appointment) return;
    try {
      setLoading(true);
      const appointmentId = appointment.appointment_id || appointment.id;
      console.log('[RegistrarAppointments] handleConfirmAppointment: appointmentId =', appointmentId);
      await confirmAppointment(appointmentId);
      await fetchAppointments();
      handleCloseDialogs();
    } catch (err) {
      console.error('Error confirming appointment:', err);
      setError('Не удалось подтвердить запись. Пожалуйста, попробуйте позже.');
    } finally {
      setLoading(false);
    }
  };

  // Отмена записи
  const handleCancelAppointment = async () => {
    console.log('handleCancelAppointment вызван');
    if (!selectedAppointment) {
      console.log('selectedAppointment пустой!');
      return;
    }
    console.log('selectedAppointment:', selectedAppointment);
    console.log('cancelReason:', cancelReason);
    try {
      setLoading(true);
      const appointmentId = selectedAppointment.appointment_id || selectedAppointment.id;
      await cancelAppointment(appointmentId, { reason: cancelReason });
      await fetchAppointments();
      handleCloseDialogs();
    } catch (err) {
      console.error('Error cancelling appointment:', err);
      setError('Не удалось отменить запись. Пожалуйста, попробуйте позже.');
    } finally {
      setLoading(false);
    }
  };

  // Обработка фильтрации записей
  const filteredAppointments = () => {
    let filtered = [...appointments];
    
    // Фильтрация по выбранному врачу (если выбран)
    if (doctorFilter) {
      filtered = filtered.filter(app => 
        app.doctor?.user_id === doctorFilter.user_id || 
        app.doctor?.id === doctorFilter.id
      );
    }

    // Фильтрация по вкладке
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    switch (activeTab) {
      case 0: // Сегодня - только подтвержденные записи на сегодня
        return filtered.filter(app => {
          const appDate = new Date(app.appointment_time);
          const appDay = new Date(appDate.getFullYear(), appDate.getMonth(), appDate.getDate());
          return appDay.getTime() === today.getTime() && app.status === 'scheduled';
        });
        
      case 1: // Запланированные - только подтвержденные записи на будущие даты (не сегодня)
        return filtered.filter(app => {
          const appDate = new Date(app.appointment_time);
          const appDay = new Date(appDate.getFullYear(), appDate.getMonth(), appDate.getDate());
          return appDay.getTime() > today.getTime() && app.status === 'scheduled';
        });
        
      case 2: // Все записи - все подтвержденные записи независимо от даты
        return filtered.filter(app => app.status === 'scheduled');
        
      case 3: // Заявки на прием - записи в статусе "на рассмотрении"
        return filtered.filter(app => app.status === 'pending');
        
      default:
        return filtered;
    }
  };

  // Определение цвета статуса
  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled': return 'success';
      case 'pending': return 'warning';
      case 'attended': return 'info';
      case 'cancelled': return 'error';
      default: return 'default';
    }
  };

  // Перевод статуса на русский
  const getStatusText = (status) => {
    switch (status) {
      case 'scheduled': return 'Подтвержден';
      case 'pending': return 'На рассмотрении';
      case 'attended': return 'Завершен';
      case 'cancelled': return 'Отменен';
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

  // Форматирование времени
  const formatTime = (timeStr) => {
    try {
      return format(new Date(timeStr), 'HH:mm', { locale: ru });
    } catch (e) {
      return timeStr;
    }
  };

  // Форматирование ФИО
  const formatPersonName = (person) => {
    if (!person) return 'Не указан';
    return `${person.last_name} ${person.first_name} ${person.patronymic || ''}`.trim();
  };

  if (loading && appointments.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, mt: 2 }}>
        <Typography variant="h5">Управление записями</Typography>
        <Button 
          variant="contained" 
          color="primary" 
          startIcon={<AddIcon />}
          onClick={() => setCreateDialogOpen(true)}
        >
          Создать запись
        </Button>
      </Box>

      {/* Информационное сообщение при переходе из уведомлений */}
      {showNotificationAlert && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Вы перешли со страницы уведомлений. Отображены заявки на рассмотрении, которые требуют вашего внимания.
        </Alert>
      )}

      {showFilters && (
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={3}>
              <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ru}>
                <DatePicker
                  label="Выберите дату"
                  value={selectedDate}
                  onChange={handleDateChange}
                  inputFormat="dd.MM.yyyy"
                  renderInput={(params) => <TextField {...params} fullWidth />}
                />
              </LocalizationProvider>
            </Grid>
            <Grid item xs={12} md={3}>
              <FormControl fullWidth>
                <InputLabel id="status-filter-label">Статус</InputLabel>
                <Select
                  labelId="status-filter-label"
                  id="status-filter"
                  value={statusFilter}
                  label="Статус"
                  onChange={handleStatusFilterChange}
                >
                  <MenuItem value="all">Все статусы</MenuItem>
                  <MenuItem value="scheduled">Подтвержденные</MenuItem>
                  <MenuItem value="pending">На рассмотрении</MenuItem>
                  <MenuItem value="attended">Завершенные</MenuItem>
                  <MenuItem value="cancelled">Отмененные</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={3}>
              <Autocomplete
                options={doctors}
                getOptionLabel={(option) => `${option.last_name} ${option.first_name} (${option.specialization_name || option.doctor?.specialization_name || 'Врач'})`}
                value={doctorFilter}
                onChange={handleDoctorFilterChange}
                renderInput={(params) => <TextField {...params} label="Врач" />}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <Button 
                variant="outlined" 
                fullWidth 
                onClick={handleResetFilters}
              >
                Сбросить фильтры
              </Button>
            </Grid>
          </Grid>
        </Paper>
      )}

      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          indicatorColor="primary"
          textColor="primary"
          variant="fullWidth"
        >
          <Tab icon={<CalendarTodayIcon />} iconPosition="start" label="Сегодня" />
          <Tab icon={<EventNoteIcon />} iconPosition="start" label="Запланированные" />
          <Tab icon={<AccessTimeIcon />} iconPosition="start" label="Все записи" />
          <Tab icon={<AssignmentIcon />} iconPosition="start" label="Заявки на прием" />
        </Tabs>
      </Paper>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column' }}>
        {filteredAppointments().length === 0 ? (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="h6" color="textSecondary">
              {activeTab === 0 
                ? 'На сегодня нет подтвержденных записей' 
                : activeTab === 1 
                  ? 'Нет запланированных записей на будущие даты' 
                  : activeTab === 2
                    ? 'Нет подтвержденных записей' 
                    : 'Нет заявок на рассмотрении'}
            </Typography>
            <Button
              variant="contained"
              color="primary"
              startIcon={<AddIcon />}
              onClick={handleOpenCreateDialog}
              sx={{ mt: 2 }}
            >
              Создать запись
            </Button>
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Дата и время</TableCell>
                  <TableCell>Пациент</TableCell>
                  <TableCell>Врач</TableCell>
                  <TableCell>Статус</TableCell>
                  <TableCell>Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredAppointments().map((appointment) => (
                  <TableRow key={appointment.appointment_id}>
                    <TableCell>{formatDateTime(appointment.appointment_time)}</TableCell>
                    <TableCell>{appointment.patient_details ? `${appointment.patient_details.last_name} ${appointment.patient_details.first_name} ${appointment.patient_details.patronymic || ''}`.trim() : formatPersonName(appointment.patient)}</TableCell>
                    <TableCell>{appointment.doctor_details ? `${appointment.doctor_details.last_name} ${appointment.doctor_details.first_name} ${appointment.doctor_details.patronymic || ''}`.trim() : formatPersonName(appointment.doctor)}</TableCell>
                    <TableCell>
                      <Chip 
                        label={getStatusText(appointment.status)} 
                        color={getStatusColor(appointment.status)} 
                        size="small" 
                      />
                    </TableCell>
                    <TableCell>
                      {/* Кнопки действий в зависимости от статуса */}
                      {appointment.status === 'pending' && (
                        <>
                          <Button 
                            variant="contained" 
                            color="success" 
                            size="small"
                            sx={{ mr: 1 }}
                            onClick={() => {
                              console.log('[RegistrarAppointments] Кнопка Подтвердить нажата, appointment:', appointment);
                              handleConfirmAppointment(appointment);
                            }}
                          >
                            Подтвердить
                          </Button>
                          <Button 
                            variant="contained" 
                            color="error" 
                            size="small"
                            onClick={() => handleOpenCancelDialog(appointment)}
                          >
                            Отклонить
                          </Button>
                          <Button 
                            variant="outlined" 
                            size="small" 
                            sx={{ ml: 1 }}
                            onClick={() => handleOpenDetailsDialog(appointment)}
                          >
                            Подробнее
                          </Button>
                        </>
                      )}
                      {appointment.status !== 'pending' && (
                        <Button 
                          variant="contained" 
                          color="primary" 
                          size="small"
                          onClick={() => handleOpenDetailsDialog(appointment)}
                        >
                          Подробнее
                        </Button>
                      )}
                      {appointment.status === 'confirmed' && (
                        <Button 
                          variant="outlined" 
                          color="error" 
                          size="small"
                          onClick={() => handleOpenCancelDialog(appointment)}
                        >
                          Отменить
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Диалог создания записи */}
      <Dialog 
        open={createDialogOpen} 
        onClose={handleCloseDialogs}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>Создание новой записи на прием</DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 0 }}>
            <Grid item xs={12} md={6}>
              <Autocomplete
                options={patients}
                getOptionLabel={(option) => `${option.last_name} ${option.first_name} ${option.patronymic || ''}`}
                value={newAppointment.patient}
                onChange={(event, newValue) => handleNewAppointmentChange('patient', newValue)}
                renderInput={(params) => <TextField {...params} label="Пациент" required />}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <Autocomplete
                options={doctors}
                getOptionLabel={(option) => `${option.last_name} ${option.first_name} (${option.specialization_name || option.doctor?.specialization_name || 'Врач'})`}
                value={newAppointment.doctor}
                onChange={(event, newValue) => handleNewAppointmentChange('doctor', newValue)}
                renderInput={(params) => <TextField {...params} label="Врач" required />}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <Autocomplete
                options={appointmentTypes}
                getOptionLabel={(option) => `${option.name} (${option.duration_minutes} мин.)`}
                value={newAppointment.appointment_type}
                onChange={(event, newValue) => handleNewAppointmentChange('appointment_type', newValue)}
                renderInput={(params) => <TextField {...params} label="Тип приема" required />}
                renderOption={(props, option) => (
                  <li {...props}>
                    <Box component="span" sx={{ 
                      width: 14, 
                      height: 14, 
                      mr: 1, 
                      bgcolor: option.color || '#ccc',
                      display: 'inline-block',
                      borderRadius: '50%'
                    }}/>
                    {option.name} ({option.duration_minutes} мин.) - {option.description}
                  </li>
                )}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ru}>
                <DatePicker
                  label="Дата приема"
                  value={newAppointment.date}
                  onChange={(newValue) => handleNewAppointmentChange('date', newValue)}
                  inputFormat="dd.MM.yyyy"
                  minDate={new Date()}
                  renderInput={(params) => <TextField {...params} fullWidth required />}
                />
              </LocalizationProvider>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                label="Время приема"
                type="time"
                value={newAppointment.time}
                onChange={(e) => handleNewAppointmentChange('time', e.target.value)}
                fullWidth
                required
                InputLabelProps={{
                  shrink: true,
                }}
                inputProps={{
                  step: 300, // 5 минут
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Причина обращения"
                value={newAppointment.reason}
                onChange={(e) => handleNewAppointmentChange('reason', e.target.value)}
                fullWidth
                multiline
                rows={3}
                sx={darkTextFieldStyles}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Комментарий"
                value={newAppointment.comment}
                onChange={(e) => handleNewAppointmentChange('comment', e.target.value)}
                fullWidth
                multiline
                rows={3}
                sx={darkTextFieldStyles}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialogs}>Отмена</Button>
          <Button 
            onClick={handleCreateAppointment} 
            variant="contained" 
            color="primary"
          >
            Создать запись
          </Button>
        </DialogActions>
      </Dialog>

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
                Пациент: {selectedAppointment.patient_details ? 
                  `${selectedAppointment.patient_details.last_name} ${selectedAppointment.patient_details.first_name} ${selectedAppointment.patient_details.patronymic || ''}`.trim() 
                  : formatPersonName(selectedAppointment.patient)}
              </Typography>
              <Typography variant="body2">
                Врач: {selectedAppointment.doctor_details ? 
                  `${selectedAppointment.doctor_details.last_name} ${selectedAppointment.doctor_details.first_name} ${selectedAppointment.doctor_details.patronymic || ''}`.trim() 
                  : formatPersonName(selectedAppointment.doctor)}
                <Typography variant="caption" display="block" color="textSecondary">
                  {selectedAppointment.doctor_details?.doctor?.specialization_name || selectedAppointment.doctor_details?.specialization_name || selectedAppointment.doctor?.doctor?.specialization_name || selectedAppointment.doctor?.specialization_name || ''}
                </Typography>
              </Typography>
              <Typography variant="body2">
                Дата и время: {formatDateTime(selectedAppointment.appointment_time)}
              </Typography>
              <Typography variant="body2">
                Регистратор: {selectedAppointment.registrar_details 
                  ? `${selectedAppointment.registrar_details.last_name} ${selectedAppointment.registrar_details.first_name}`
                  : 'Не назначен'}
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
            onClick={() => handleConfirmAppointment(selectedAppointment)} 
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
                Пациент: {selectedAppointment.patient_details ? 
                  `${selectedAppointment.patient_details.last_name} ${selectedAppointment.patient_details.first_name} ${selectedAppointment.patient_details.patronymic || ''}`.trim() 
                  : formatPersonName(selectedAppointment.patient)}
              </Typography>
              <Typography variant="body2">
                Врач: {selectedAppointment.doctor_details ? 
                  `${selectedAppointment.doctor_details.last_name} ${selectedAppointment.doctor_details.first_name} ${selectedAppointment.doctor_details.patronymic || ''}`.trim() 
                  : formatPersonName(selectedAppointment.doctor)}
              </Typography>
              <Typography variant="body2">
                Регистратор: {selectedAppointment.registrar_details 
                  ? `${selectedAppointment.registrar_details.last_name} ${selectedAppointment.registrar_details.first_name}`
                  : 'Не назначен'}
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
            sx={darkTextFieldStyles}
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

      {/* Диалог с подробной информацией о записи */}
      <Dialog open={detailsDialogOpen} onClose={handleCloseDialogs} maxWidth="sm" fullWidth>
        <DialogTitle>Информация о записи</DialogTitle>
        <DialogContent>
          {selectedAppointment && (
            <Box sx={{ mt: 1 }}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Typography variant="subtitle2">Детали записи:</Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="body2" fontWeight="bold">Пациент:</Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography variant="body2">
                    {selectedAppointment.patient_details ? 
                      `${selectedAppointment.patient_details.last_name} ${selectedAppointment.patient_details.first_name} ${selectedAppointment.patient_details.patronymic || ''}`.trim() 
                      : formatPersonName(selectedAppointment.patient)}
                  </Typography>
                </Grid>
                
                <Grid item xs={4}>
                  <Typography variant="body2" fontWeight="bold">Врач:</Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography variant="body2">
                    {selectedAppointment.doctor_details ? 
                      `${selectedAppointment.doctor_details.last_name} ${selectedAppointment.doctor_details.first_name} ${selectedAppointment.doctor_details.patronymic || ''}`.trim() 
                      : formatPersonName(selectedAppointment.doctor)}
                    <Typography variant="caption" display="block" color="textSecondary">
                      {selectedAppointment.doctor_details?.doctor?.specialization_name || selectedAppointment.doctor_details?.specialization_name || selectedAppointment.doctor?.doctor?.specialization_name || selectedAppointment.doctor?.specialization_name || ''}
                    </Typography>
                  </Typography>
                </Grid>
                
                <Grid item xs={4}>
                  <Typography variant="body2" fontWeight="bold">Дата и время:</Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography variant="body2">{formatDateTime(selectedAppointment.appointment_time)}</Typography>
                </Grid>
                
                <Grid item xs={4}>
                  <Typography variant="body2" fontWeight="bold">Регистратор:</Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography variant="body2">
                    {selectedAppointment.registrar_details 
                      ? `${selectedAppointment.registrar_details.last_name} ${selectedAppointment.registrar_details.first_name}`
                      : 'Не назначен'}
                  </Typography>
                </Grid>
                
                <Grid item xs={4}>
                  <Typography variant="body2" fontWeight="bold">Статус:</Typography>
                </Grid>
                <Grid item xs={8}>
                  <Chip 
                    label={getStatusText(selectedAppointment.status)} 
                    color={getStatusColor(selectedAppointment.status)} 
                    size="small" 
                  />
                </Grid>
                
                <Grid item xs={12}>
                  <Typography variant="body2" fontWeight="bold">Причина обращения:</Typography>
                  <Typography variant="body2" sx={{ mt: 1, p: 1, backgroundColor: '#2e3a59', borderRadius: 1 }}>
                    {selectedAppointment.reason || 'Не указана'}
                  </Typography>
                </Grid>
                
                {selectedAppointment.status === 'cancelled' && selectedAppointment.comment && (
                  <Grid item xs={12}>
                    <Typography variant="body2" fontWeight="bold" color="error">Причина отмены:</Typography>
                    <Typography variant="body2" color="error" sx={{ mt: 1, p: 1, backgroundColor: '#2e3a59', borderRadius: 1 }}>
                      {selectedAppointment.comment}
                    </Typography>
                  </Grid>
                )}
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {selectedAppointment && selectedAppointment.status === 'pending' && (
            <>
              <Button 
                onClick={() => {
                  handleCloseDialogs();
                  handleOpenConfirmDialog(selectedAppointment);
                }} 
                color="success"
              >
                Подтвердить
              </Button>
              <Button 
                onClick={() => {
                  handleCloseDialogs();
                  handleOpenCancelDialog(selectedAppointment);
                }} 
                color="error"
              >
                Отклонить
              </Button>
            </>
          )}
          <Button onClick={handleCloseDialogs}>Закрыть</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default RegistrarAppointments; 