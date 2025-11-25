import React, { useState, useEffect } from 'react';
import { 
  Container, 
  Box, 
  Typography, 
  TextField, 
  Button, 
  Paper, 
  Grid,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  CircularProgress,
  Alert,
  Stepper,
  Step,
  StepLabel,
  Card,
  CardContent,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  IconButton,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  useMediaQuery,
  useTheme
} from '@mui/material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import PersonIcon from '@mui/icons-material/Person';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import InfoIcon from '@mui/icons-material/Info';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import ruLocale from 'date-fns/locale/ru';
import { format, addDays, isWeekend } from 'date-fns';
import { useNavigate, useSearchParams, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAppointment } from '../../context/AppointmentContext';
import AllAppointmentService from '../../services/for_appointments/All_Roles';
import PatientAndRegisterAppointmentService from '../../services/for_appointments/PatientAndRegister';
import DocAndRegAppointmentService from '../../services/for_appointments/DoctorAndRegister';
import DoctorFilters from '../../components/doctors/DoctorFilters';

// Шаги записи на прием
const steps = ['Выбор врача', 'Выбор даты', 'Выбор времени', 'Подтверждение'];

// Универсальная функция для отображения ФИО врача
const getDoctorName = (doctor) => {
  if (doctor.full_name) return doctor.full_name;
  if (doctor.user && (doctor.user.last_name || doctor.user.first_name)) {
    return `${doctor.user.last_name || ''} ${doctor.user.first_name || ''} ${doctor.user.patronymic || ''}`.trim();
  }
  if (doctor.last_name || doctor.first_name) {
    return `${doctor.last_name || ''} ${doctor.first_name || ''} ${doctor.patronymic || ''}`.trim();
  }
  return 'Неизвестный врач';
};

// Для отображения и выбора врача
const getDoctorId = (doctor) => doctor.doctor_id;

// Для API-запроса - теперь всегда doctor_id
const getDoctorApiId = (doctor) => {
  // Сначала проверяем наличие doctor_id
  if (doctor.doctor_id) {
    return doctor.doctor_id;
  }
  // Затем проверяем наличие user_id в объекте врача
  if (doctor.user_id) {
    return doctor.user_id;
  }
  // В последнюю очередь проверяем наличие объекта user и его id
  if (doctor.user && doctor.user.id) {
    return doctor.user.id;
  }
  
  // Если ничего не найдено, используем любой доступный id
  return doctor.id || doctor.doctor_id || '';
};

export default function PatientAppointment() {
  const { currentUser } = useAuth();
  const { createAppointment } = useAppointment();
  const navigate = useNavigate();
  
  const [activeStep, setActiveStep] = useState(0);
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [appointmentReason, setAppointmentReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [appointmentTypes, setAppointmentTypes] = useState([]);
  const [selectedAppointmentType, setSelectedAppointmentType] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('');
  
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  // Загрузка списка врачей
  useEffect(() => {
    const fetchDoctors = async () => {
      // Если уже используется фильтрация через DoctorFilters компонент,
      // то список врачей будет загружен через него
      if (selectedDepartment || selectedSpecialization) {
        return;
      }
      
      setLoading(true);
      try {
        const response = await AllAppointmentService.getDoctors();
        console.log('Doctors API response:', response);
        // Проверяем, что response содержит results
        if (response && response.results && Array.isArray(response.results)) {
          setDoctors(response.results);
        } else {
          setDoctors([]);
          console.error('Список врачей пуст или имеет неправильный формат:', response);
        }
      } catch (error) {
        console.error('Ошибка при загрузке списка врачей:', error);
        setError('Не удалось загрузить список врачей. Пожалуйста, попробуйте позже.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchDoctors();
  }, [selectedDepartment, selectedSpecialization]);
  
  // Загрузка доступных слотов при выборе даты и врача
  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      fetchAvailableSlots();
    }
  }, [selectedDoctor, selectedDate]);
  
  // Загрузка типов приёма
  useEffect(() => {
    const fetchAppointmentTypes = async () => {
      try {
        const types = await AllAppointmentService.getAppointmentTypes();
        if (Array.isArray(types)) {
          setAppointmentTypes(types);
        } else if (types && types.results) {
          setAppointmentTypes(types.results);
        } else {
          setAppointmentTypes([]);
        }
      } catch (e) {
        setAppointmentTypes([]);
      }
    };
    fetchAppointmentTypes();
  }, []);
  
  // Функция для загрузки доступных слотов
  const fetchAvailableSlots = async () => {
    setLoading(true);
    setAvailableSlots([]);
    setError(''); // Сбрасываем предыдущие ошибки
    try {
      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      
      // Находим объект врача по ID
      const doctorObj = doctors.find(doc => String(getDoctorId(doc)) === selectedDoctor);
      
      if (!doctorObj) {
        setError('Ошибка: не удалось найти информацию о выбранном враче');
        setLoading(false);
        return;
      }
      
      // Используем подходящий ID для API
      const apiDoctorId = getDoctorApiId(doctorObj);
      
      console.log('Запрос слотов для doctorId:', apiDoctorId, 'на дату:', formattedDate);
      
      const response = await PatientAndRegisterAppointmentService.getAvailableSlots(apiDoctorId, formattedDate);
      console.log('Available slots response:', response);
      
      // Проверяем формат ответа и устанавливаем слоты
      if (response && response.results && Array.isArray(response.results)) {
        // Только доступные слоты (для совместимости с обоими API типами)
        const slots = response.results.map(slot => ({
          ...slot,
          available: slot.available !== undefined ? slot.available : slot.is_available
        }));
        console.log('Processed slots:', slots);
        setAvailableSlots(slots);
        
        // Если есть примечание в ответе, показываем его как предупреждение
        if (response.note) {
          setError(response.note);
        }
      } else if (Array.isArray(response)) {
        // Обрабатываем случай, когда API возвращает простой массив
        const slots = response.map(slot => ({
          ...slot,
          available: slot.available !== undefined ? slot.available : slot.is_available,
          id: slot.id || `slot-${slot.time.replace(':', '-')}`
        }));
        console.log('Processed array slots:', slots);
        setAvailableSlots(slots);
      } else {
        setAvailableSlots([]);
        console.error('Неправильный формат ответа для доступных слотов:', response);
        setError('Получен неправильный формат данных от сервера. Пожалуйста, попробуйте позже или выберите другую дату.');
      }
    } catch (error) {
      console.error('Ошибка при загрузке доступных слотов:', error);
      // Если сервер вернул detail — показываем его пользователю
      if (error.response && error.response.data && error.response.data.detail) {
        const errorDetail = error.response.data.detail;
        if (errorDetail === "В этот день врач не принимает") {
          setError("В этот день врач не работает. Пожалуйста, выберите другую дату.");
        } else {
          setError(errorDetail);
        }
      } else {
        setError('Не удалось загрузить доступные слоты. Сервер временно недоступен. Пожалуйста, попробуйте позже или выберите другую дату.');
      }
      setAvailableSlots([]); // Гарантируем, что массив слотов пустой
    } finally {
      setLoading(false);
    }
  };
  
  // Функция для перехода к следующему шагу
  const handleNext = () => {
    setActiveStep((prevActiveStep) => prevActiveStep + 1);
  };
  
  // Функция для возврата к предыдущему шагу
  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };
  
  // Функция для выбора врача
  const handleDoctorSelect = (event) => {
    const selectedValue = event.target.value;
    
    // Находим объект врача по ID
    const selectedDoctorObj = doctors.find(doc => String(getDoctorId(doc)) === selectedValue);
    
    // Сохраняем ID для отображения
    setSelectedDoctor(selectedValue);

    setSelectedDate(null);
    setSelectedSlot(null);
    setAvailableSlots([]);
  };
  
  // Функция для выбора даты
  const handleDateSelect = (date) => {
    setSelectedDate(date);
    setSelectedSlot(null);
  };
  
  // Функция для выбора времени
  const handleSlotSelect = (slot) => {
    setSelectedSlot(slot);
  };

  // Функция обработки ввода причины записи
  const handleReasonChange = (e) => {
    setAppointmentReason(e.target.value);
  };
  
  // Функция для подтверждения записи
  const handleConfirm = async () => {
    console.log('[PatientAppointment] handleConfirm вызван');
    setLoading(true);
    setError('');
    try {
      if (!currentUser) {
        console.log('[PatientAppointment] Пользователь не авторизован, переход на /login');
        navigate('/login', { state: { from: '/patient-appointment' } });
        return;
      }
      
      // Проверяем доступность выбранного слота и наличие рабочего времени врача
      console.log(`[PatientAppointment] Запрашиваем доступные слоты для врача ${selectedDoctor} на дату ${format(selectedDate, 'yyyy-MM-dd')}`);
      
      // Находим объект врача по ID
      const doctorObj = doctors.find(doc => String(getDoctorId(doc)) === selectedDoctor);
      
      if (!doctorObj) {
        console.error('[PatientAppointment] Не удалось найти информацию о выбранном враче');
        setError('Ошибка: не удалось найти информацию о выбранном враче');
        return;
      }
      
      // Используем подходящий ID для API
      const apiDoctorId = getDoctorApiId(doctorObj);
      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      
      // Проверяем доступность слота
      const slotsResponse = await PatientAndRegisterAppointmentService.getAvailableSlots(apiDoctorId, formattedDate);
      
      if (!slotsResponse || 
          (slotsResponse.results && slotsResponse.results.length === 0) || 
          (Array.isArray(slotsResponse) && slotsResponse.length === 0)) {
        console.error('[PatientAppointment] Нет доступных слотов на выбранную дату:', slotsResponse);
        setError('В этот день у врача нет рабочего времени. Пожалуйста, выберите другую дату.');
        return;
      }
      
      // Получаем день недели для выбранной даты (0 - воскресенье, 6 - суббота)
      const dayOfWeek = selectedDate.getDay();
      // Преобразуем в формат рабочего времени (0 - понедельник, 6 - воскресенье)
      const workTimeDay = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      
      // Получаем расписание врача
      let doctorWorkTimeId = null;
      try {
        const workTimesResponse = await DocAndRegAppointmentService.getDoctorWorkTime(apiDoctorId, { day_of_week: workTimeDay });
        console.log('[PatientAppointment] Расписание врача:', workTimesResponse);
        
        if (workTimesResponse && workTimesResponse.length > 0) {
          doctorWorkTimeId = workTimesResponse[0].work_time_id;
          console.log('[PatientAppointment] Найден ID расписания врача:', doctorWorkTimeId);
        }
      } catch (error) {
        console.error('[PatientAppointment] Ошибка при получении расписания врача:', error);
      }
      
      // Формируем полную дату и время приема
      const dateTimeStr = `${format(selectedDate, 'yyyy-MM-dd')}T${selectedSlot.time}`;
      console.log(`[PatientAppointment] Строка даты и времени: ${dateTimeStr}`);
      
      // Формируем данные для API в соответствии с ожиданиями бэкенда
      const appointmentData = {
        patient_id: currentUser.user_id, // ID текущего пользователя
        doctor_id: selectedDoctor,
        appointment_time: dateTimeStr, // Отправляем локальное время
        reason: appointmentReason || 'Консультация',
        appointment_type: selectedAppointmentType,
        doctor_work_time_id: doctorWorkTimeId // Добавляем ID расписания врача
      };
      
      console.log('[PatientAppointment] Попытка создать заявку:', appointmentData);
      const result = await createAppointment(appointmentData);
      console.log('[PatientAppointment] Заявка успешно создана, ответ:', result);
      
      // Показываем успешное сообщение
      setSuccess(true);
      setOpenDialog(true);
    } catch (error) {
      console.error('[PatientAppointment] Ошибка при создании записи:', error);
      // Добавляем подробный вывод ошибки, если она есть в ответе
      if (error.response?.data) {
        console.error('[PatientAppointment] Детали ошибки:', error.response.data);
        
        // Если ошибка в конкретных полях, форматируем их в сообщение
        const errorDetails = error.response.data;
        if (typeof errorDetails === 'object' && !Array.isArray(errorDetails)) {
          // Прямой вывод для отладки всего объекта ошибки
          console.log('Объект ошибки:', JSON.stringify(errorDetails));
          
          // Обработка сообщений ошибок для разных форматов ответа от сервера
          if (errorDetails.non_field_errors) {
            setError(`Ошибка: ${errorDetails.non_field_errors.join(', ')}`);
          } else {
            // Форматируем другие поля ошибок
            const errorMessages = Object.entries(errorDetails)
              .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`)
              .join('; ');
            setError(`Ошибка: ${errorMessages}`);
          }
        } else if (typeof errorDetails === 'string') {
          setError(`Ошибка: ${errorDetails}`);
        } else {
          setError('Произошла ошибка при создании записи. Пожалуйста, попробуйте позже.');
        }
      } else {
        setError('Не удалось создать запись. Пожалуйста, попробуйте позже.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Закрытие диалога и перенаправление
  const handleCloseDialog = () => {
    setOpenDialog(false);
    navigate('/appointments');
  };
  
  // Функция для определения, должна ли дата быть отключена
  const shouldDisableDate = (date) => {
    // Базовая проверка: прошедшие даты
    const isDisabledBasic = date < addDays(new Date(), 1);
    
    if (isDisabledBasic) return true;
    
    // Если врач не выбран, не выполняем дополнительные проверки
    if (!selectedDoctor) return false;
    
    // Рабочие дни (пн-пт в формате JavaScript: 1-5)
    const weekday = date.getDay(); // 0-воскресенье, 1-понедельник, ...
    const isWorkingDay = weekday >= 1 && weekday <= 5;
    
    return !isWorkingDay; // Блокируем нерабочие дни
  };
  
  // Обработчик изменения отделения из компонента фильтров
  const handleDepartmentChange = (departmentId) => {
    setSelectedDepartment(departmentId);
    setSelectedDoctor(''); // Сбрасываем выбранного врача при смене отделения
  };
  
  // Обработчик изменения специализации из компонента фильтров
  const handleSpecializationChange = (specializationId) => {
    setSelectedSpecialization(specializationId);
    setSelectedDoctor(''); // Сбрасываем выбранного врача при смене специализации
  };
  
  // Обработчик загрузки списка врачей из компонента фильтров
  const handleDoctorsLoaded = (doctorsData) => {
    // Отладочная информация о полях врача
    if (doctorsData && doctorsData.length > 0) {
      console.log('Пример врача (все поля):', doctorsData[0]);
      console.log('Все поля врача:', Object.keys(doctorsData[0]));
      
      // Проверяем наличие user_id или user 
      if (doctorsData[0].user_id) {
        console.log('НАЙДЕНО user_id:', doctorsData[0].user_id);
      } else if (doctorsData[0].user) {
        console.log('НАЙДЕНО user:', doctorsData[0].user);
        if (doctorsData[0].user.id) {
          console.log('НАЙДЕНО user.id:', doctorsData[0].user.id);
        }
      } else {
        console.log('ВНИМАНИЕ: поля user_id или user не найдены в объекте врача!');
      }
    }
    
    setDoctors(doctorsData);
  };
  
  // Содержимое шага
  const getStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <Box sx={{ mt: isMobile ? 2 : 4 }}>
            <Typography variant={isMobile ? 'subtitle1' : 'h6'} gutterBottom>
              Выберите врача
            </Typography>
            <Paper sx={{ p: isMobile ? 1.5 : 3, mb: isMobile ? 2 : 3 }}>
              <Typography variant={isMobile ? 'body2' : 'subtitle1'} gutterBottom>
                Фильтры
              </Typography>
              <DoctorFilters 
                onDepartmentChange={handleDepartmentChange}
                onSpecializationChange={handleSpecializationChange}
                onDoctorsLoaded={handleDoctorsLoaded}
                compact={true}
              />
            </Paper>
            {doctors.length > 0 ? (
              <FormControl fullWidth sx={{ mt: 2 }} size={isMobile ? 'small' : 'medium'}>
                <InputLabel id="doctor-select-label">Врач</InputLabel>
                <Select
                  labelId="doctor-select-label"
                  id="doctor-select"
                  value={String(selectedDoctor || '')}
                  label="Врач"
                  onChange={handleDoctorSelect}
                  fullWidth
                  size={isMobile ? 'small' : 'medium'}
                >
                  {doctors.map((doctor, idx) => {
                    const doctorId = String(getDoctorId(doctor));
                    return (
                      <MenuItem 
                        key={doctorId || `doctor-${idx}`}
                        value={doctorId}
                      >
                        {selectedSpecialization
                          ? getDoctorName(doctor)
                          : `${getDoctorName(doctor)} - ${doctor.specialization_name || 'Врач'}`}
                      </MenuItem>
                    );
                  })}
                </Select>
              </FormControl>
            ) : (
              <Alert severity="info" sx={{ mt: 2 }}>
                {selectedDepartment 
                  ? selectedSpecialization 
                    ? 'По выбранной специализации нет доступных врачей' 
                    : 'В этом отделении нет доступных врачей'
                  : 'Пожалуйста, выберите отделение для просмотра доступных врачей'}
              </Alert>
            )}
          </Box>
        );
      case 1:
        return (
          <Box sx={{ mt: isMobile ? 2 : 4 }}>
            <Typography variant={isMobile ? 'subtitle1' : 'h6'} gutterBottom>
              Выберите дату
            </Typography>
            <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ruLocale}>
              <DatePicker
                label="Дата приема"
                value={selectedDate}
                onChange={handleDateSelect}
                inputFormat="dd.MM.yyyy"
                minDate={addDays(new Date(), 1)}
                shouldDisableDate={shouldDisableDate}
                renderInput={(params) => (
                  <TextField {...params} margin="normal" fullWidth required size={isMobile ? 'small' : 'medium'} />
                )}
              />
            </LocalizationProvider>
          </Box>
        );
      case 2:
        return (
          <Box sx={{ mt: isMobile ? 2 : 4 }}>
            <Typography variant={isMobile ? 'subtitle1' : 'h6'} gutterBottom>
              Выберите время
            </Typography>
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                <CircularProgress />
              </Box>
            ) : error ? (
              <Alert 
                severity={error.includes("врач не работает") ? "warning" : "error"} 
                sx={{ mt: 2 }}
                icon={error.includes("врач не работает") ? <CalendarMonthIcon /> : undefined}
              >
                {error}
              </Alert>
            ) : availableSlots.length === 0 ? (
              <Alert severity="info" sx={{ mt: 2 }}>
                На выбранную дату нет доступных слотов. Пожалуйста, выберите другую дату.
              </Alert>
            ) : (
              <>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  <InfoIcon fontSize="small" sx={{ verticalAlign: 'middle', mr: 0.5 }} />
                  Время указано по местному часовому поясу поликлиники
                </Typography>
                <Grid container spacing={isMobile ? 1 : 2} sx={{ mt: 1 }}>
                  {Array.isArray(availableSlots) && availableSlots.map((slot) => {
                    const isSlotAvailable = slot.available !== undefined ? slot.available : 
                                           (slot.is_available !== undefined ? slot.is_available : true);
                    const displayTime = slot.time.slice(0, 5);
                    return (
                      <Grid item xs={6} sm={4} md={3} key={slot.id || `time-${slot.time}`}>
                        <Button
                          variant={selectedSlot && selectedSlot.time === slot.time ? "contained" : "outlined"}
                          color="primary"
                          fullWidth
                          size={isMobile ? 'small' : 'medium'}
                          onClick={() => handleSlotSelect(slot)}
                          disabled={!isSlotAvailable}
                          sx={{
                            bgcolor: !isSlotAvailable ? 'rgba(0,0,0,0.05)' : undefined,
                            '&:hover': {
                              bgcolor: !isSlotAvailable ? 'rgba(0,0,0,0.05)' : undefined
                            }
                          }}
                        >
                          {displayTime}
                        </Button>
                      </Grid>
                    );
                  })}
                </Grid>
              </>
            )}
          </Box>
        );
      case 3:
        return (
          <Box sx={{ mt: isMobile ? 2 : 4 }}>
            <Typography variant={isMobile ? 'subtitle1' : 'h6'} gutterBottom>
              Подтвердите запись
            </Typography>
            <Card variant="outlined" sx={{ mb: isMobile ? 2 : 3 }}>
              <CardContent>
                <List dense={isMobile}>
                  <ListItem>
                    <ListItemIcon>
                      <PersonIcon />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Врач" 
                      secondary={
                        selectedDoctor ? 
                        (() => {
                          const doctor = doctors.find(d => String(getDoctorId(d)) === String(selectedDoctor));
                          return doctor ? getDoctorName(doctor) : 'Не выбран';
                        })() : 
                        'Не выбран'
                      } 
                    />
                  </ListItem>
                  <Divider />
                  <ListItem>
                    <ListItemIcon>
                      <CalendarMonthIcon />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Дата" 
                      secondary={selectedDate ? format(selectedDate, 'dd.MM.yyyy', { locale: ruLocale }) : 'Не выбрана'} 
                    />
                  </ListItem>
                  <Divider />
                  <ListItem>
                    <ListItemIcon>
                      <AccessTimeIcon />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Время" 
                      secondary={
                        <>
                          {selectedSlot ? selectedSlot.time.slice(0, 5) : 'Не выбрано'}
                          <Typography variant="caption" display="block" color="text.secondary">
                            <InfoIcon fontSize="inherit" sx={{ verticalAlign: 'text-bottom', mr: 0.5 }} />
                            Местное время поликлиники
                          </Typography>
                        </>
                      } 
                    />
                  </ListItem>
                </List>
              </CardContent>
            </Card>
            <Typography variant={isMobile ? 'body2' : 'subtitle1'} gutterBottom>
              Тип приёма
            </Typography>
            <FormControl fullWidth sx={{ mb: 2 }} size={isMobile ? 'small' : 'medium'}>
              <InputLabel id="appointment-type-select-label">Тип приёма</InputLabel>
              <Select
                labelId="appointment-type-select-label"
                id="appointment-type-select"
                value={selectedAppointmentType}
                label="Тип приёма"
                onChange={e => setSelectedAppointmentType(e.target.value)}
                required
                size={isMobile ? 'small' : 'medium'}
              >
                {appointmentTypes.map(type => (
                  <MenuItem key={type.id} value={type.id}>
                    {type.name} ({type.duration_minutes} мин.)
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Typography variant={isMobile ? 'body2' : 'subtitle1'} gutterBottom>
              Причина обращения
            </Typography>
            <TextField
              label="Опишите причину посещения врача"
              multiline
              rows={isMobile ? 3 : 4}
              fullWidth
              value={appointmentReason}
              onChange={handleReasonChange}
              sx={{ mb: 2 }}
              size={isMobile ? 'small' : 'medium'}
            />
          </Box>
        );
      default:
        return 'Неизвестный шаг';
    }
  };

  return (
    <Container maxWidth={isMobile ? 'sm' : 'md'} sx={{ mt: isMobile ? 2 : 4, mb: isMobile ? 2 : 8, px: isMobile ? 0.5 : 2 }}>
      <Paper sx={{ p: isMobile ? 1.5 : 3 }}>
        <Typography variant={isMobile ? 'h5' : 'h4'} component="h1" gutterBottom align="center">
          Запись на приём
        </Typography>
        <Stepper activeStep={activeStep} sx={{ pt: isMobile ? 1 : 3, pb: isMobile ? 2 : 5 }} alternativeLabel={isMobile}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
        {getStepContent(activeStep)}
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
        <Box sx={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', mt: 3, gap: isMobile ? 2 : 0 }}>
          <Button 
            disabled={activeStep === 0 || loading} 
            onClick={handleBack}
            variant="outlined"
            fullWidth={isMobile}
            size={isMobile ? 'medium' : 'large'}
          >
            Назад
          </Button>
          {activeStep === steps.length - 1 ? (
            <Button
              variant="contained"
              onClick={handleConfirm}
              disabled={!selectedDoctor || !selectedDate || !selectedSlot || loading}
              fullWidth={isMobile}
              size={isMobile ? 'medium' : 'large'}
            >
              {loading ? <CircularProgress size={24} /> : 'Подтвердить запись'}
            </Button>
          ) : (
            <Button 
              variant="contained" 
              onClick={handleNext}
              disabled={
                (activeStep === 0 && !selectedDoctor) ||
                (activeStep === 1 && !selectedDate) ||
                (activeStep === 2 && !selectedSlot) ||
                loading
              }
              fullWidth={isMobile}
              size={isMobile ? 'medium' : 'large'}
            >
              Далее
            </Button>
          )}
        </Box>
      </Paper>
      {/* Диалог успешной записи */}
      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        aria-labelledby="alert-dialog-title"
        aria-describedby="alert-dialog-description"
        fullScreen={isMobile}
        maxWidth={isMobile ? false : 'xs'}
        fullWidth
      >
        <DialogTitle id="alert-dialog-title">
          Запись успешно создана
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="alert-dialog-description">
            Ваша запись на приём успешно создана! Вы можете просмотреть детали записи в разделе "Записи на приём".
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog} color="primary" autoFocus fullWidth={isMobile} size={isMobile ? 'medium' : 'large'}>
            Перейти к записям
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
} 