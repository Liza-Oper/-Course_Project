import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Container, Typography, Paper, Button, Box, CircularProgress, Alert } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import DoctorFilter from './DoctorFilters';
import DoctorList from './DoctorList';
import WeekSchedule from './WeekSchedule';
import DaySchedule from './DaySchedule';
import { useAppointment } from '../../context/AppointmentContext';
import { format, addDays, startOfWeek } from 'date-fns';
import AllAppointmentService from '../../services/for_appointments/All_Roles';

const DoctorSchedulePage = () => {
  const {
    getDoctors,
    getDoctorWorkTimes,
    fetchAppointments,
    loading,
    error
  } = useAppointment();

  // Состояния
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [currentWeekStart, setCurrentWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [selectedDate, setSelectedDate] = useState(null);
  const [viewMode, setViewMode] = useState('week');
  const [weekSchedule, setWeekSchedule] = useState([]);
  const [daySchedule, setDaySchedule] = useState([]);
  const [filters, setFilters] = useState({ department: '', specialization: '', name: '' });
  const [localLoading, setLocalLoading] = useState(false);
  const [localError, setLocalError] = useState(null);

  // Загрузка всех врачей при первой инициализации
  useEffect(() => {
    console.log('Инициализация - загружаем всех врачей напрямую через сервис');
    const fetchAllDoctors = async () => {
      try {
        setLocalLoading(true);
        // Используем сервис напрямую вместо useAppointment
        const response = await AllAppointmentService.getDoctors(true);
        console.log('Получены врачи при инициализации:', response);
        
        const doctorsList = Array.isArray(response) 
          ? response 
          : (response.results ? response.results : []);
        
        console.log(`Загружено ${doctorsList.length} врачей`);
        setDoctors(doctorsList);
      } catch (err) {
        console.error('Ошибка при загрузке врачей:', err);
        setLocalError('Не удалось загрузить список врачей');
      } finally {
        setLocalLoading(false);
      }
    };
    
    fetchAllDoctors();
  }, []);

  // Обработка фильтрации при изменении фильтров
  useEffect(() => {
    const applyFilters = async () => {
      try {
        setLocalLoading(true);
        
        const departmentId = filters.department;
        const specializationId = filters.specialization;
        const name = filters.name;
        
        // Проверяем текущие фильтры
        console.log('Текущие фильтры:', {
          department: departmentId,
          specialization: specializationId,
          name
        });
        
        let doctorsList = [];
        
        // Логика применения фильтров
        if (departmentId && !specializationId) {
          // Фильтр только по департаменту
          console.log(`Запрос врачей по отделению ${departmentId}`);
          const response = await AllAppointmentService.getDoctorsByDepartment(departmentId, { detailed: true });
          doctorsList = Array.isArray(response) ? response : (response.results || []);
        } else if (specializationId) {
          // Фильтр по специализации (приоритетнее департамента)
          console.log(`Запрос врачей по специализации ${specializationId}`);
          const response = await AllAppointmentService.getDoctorsBySpecialization(specializationId, { detailed: true });
          doctorsList = Array.isArray(response) ? response : (response.results || []);
        } else if (!departmentId && !specializationId) {
          // Нет фильтров по API - загружаем всех
          console.log('Запрос всех врачей - нет фильтров департамент/специализация');
          const response = await AllAppointmentService.getDoctors(true);
          doctorsList = Array.isArray(response) ? response : (response.results || []);
        }
        
        console.log(`Получено ${doctorsList.length} врачей после фильтрации`);
        setDoctors(doctorsList);
      } catch (err) {
        console.error('Ошибка при применении фильтров:', err);
        setLocalError('Ошибка при фильтрации врачей');
      } finally {
        setLocalLoading(false);
      }
    };
    
    // Если у нас уже есть врачи и изменились только фильтры по имени,
    // не делаем новый запрос (фильтрация по имени происходит на клиенте)
    const shouldMakeRequest = filters.department !== '' || filters.specialization !== '';
    
    if (shouldMakeRequest) {
      console.log('Изменились фильтры department/specialization - делаем новый запрос');
      applyFilters();
    } else if (filters.department === '' && filters.specialization === '' && doctors.length === 0) {
      // Если нет фильтров, но и нет врачей - загружаем всех
      console.log('Нет фильтров и нет врачей - загружаем всех');
      applyFilters();
    }
  }, [filters.department, filters.specialization]);

  // Клиентская фильтрация по ФИО
  const filteredDoctors = useMemo(() => {
    if (!filters.name.trim()) {
      console.log(`Фильтрация по ФИО: пустой фильтр, показываем всех ${doctors.length} врачей`);
      return doctors;
    }
    
    const needle = filters.name.toLowerCase();
    const filtered = doctors.filter((doctor) => {
      const fullName = `${doctor.full_name || ''}`.toLowerCase();
      return fullName.includes(needle);
    });
    
    console.log(`Фильтрация по ФИО: "${filters.name}" - найдено ${filtered.length} врачей из ${doctors.length}`);
    return filtered;
  }, [doctors, filters.name]);

  // Обработка изменения фильтров
  const handleFilterChange = (newFilters) => {
    console.log('Изменение фильтров:', newFilters);
    setFilters(newFilters);
    setSelectedDoctor(null);
  };

  // Формирование weekSchedule
  const buildWeekSchedule = useCallback(async () => {
    if (!selectedDoctor) return setWeekSchedule([]);
    setLocalLoading(true);
    try {
      const doctorId = selectedDoctor.id || selectedDoctor.doctor_id || selectedDoctor.user_id;
      console.log(`Запрос рабочих часов для врача ${doctorId}`);
      const workTimes = await getDoctorWorkTimes(doctorId);
      console.log(`Получены рабочие часы:`, workTimes);
      
      const week = [];
      for (let i = 0; i < 7; i++) {
        const date = addDays(currentWeekStart, i);
        const dayOfWeek = date.getDay() === 0 ? 6 : date.getDay() - 1;
        if (dayOfWeek === 5 || dayOfWeek === 6) {
          week.push({ date, status: 'Выходной день' });
          continue;
        }
        const workTime = (workTimes || []).find(wt => wt.day_of_week === dayOfWeek);
        if (!workTime) {
          week.push({ date, status: 'Нерабочий день' });
          continue;
        }
        // Получаем записи на этот день
        const dateStr = format(date, 'yyyy-MM-dd');
        console.log(`Запрос записей на ${dateStr} для врача ${doctorId}`);
        const appointmentsData = await fetchAppointments({ doctor_id: doctorId, date: dateStr });
        const appointments = Array.isArray(appointmentsData) 
          ? appointmentsData 
          : (appointmentsData?.results || []);
        console.log(`Получено ${appointments.length} записей на ${dateStr}`);
        
        week.push({ date, status: appointments.length > 0 ? 'Есть записи' : 'Нет записей' });
      }
      setWeekSchedule(week);
      setLocalError(null);
    } catch (err) {
      console.error('Ошибка загрузки расписания:', err);
      setLocalError('Ошибка загрузки расписания');
      setWeekSchedule([]);
    } finally {
      setLocalLoading(false);
    }
  }, [selectedDoctor, currentWeekStart, getDoctorWorkTimes, fetchAppointments]);

  // Формирование daySchedule (аналогично DoctorAppointments.jsx)
  const buildDaySchedule = useCallback(async () => {
    if (!selectedDoctor || !selectedDate) return setDaySchedule([]);
    setLocalLoading(true);
    try {
      const doctorId = selectedDoctor.id || selectedDoctor.doctor_id || selectedDoctor.user_id;
      const workTimes = await getDoctorWorkTimes(doctorId);
      const dayOfWeek = selectedDate.getDay() === 0 ? 6 : selectedDate.getDay() - 1;
      if (dayOfWeek === 5 || dayOfWeek === 6) {
        setDaySchedule([]);
        setLocalLoading(false);
        return;
      }
      const workTime = (workTimes || []).find(wt => wt.day_of_week === dayOfWeek);
      if (!workTime) {
        setDaySchedule([]);
        setLocalLoading(false);
        return;
      }
      // Получаем записи на этот день
      const appointmentsData = await fetchAppointments({ doctor_id: doctorId, date: format(selectedDate, 'yyyy-MM-dd') });
      const appointments = Array.isArray(appointmentsData) ? appointmentsData : (appointmentsData?.results || []);
      // Генерируем слоты времени с интервалом 30 минут
      const slots = [];
      let current = new Date(selectedDate);
      current.setHours(parseInt(workTime.start_time.split(':')[0], 10), parseInt(workTime.start_time.split(':')[1], 10), 0, 0);
      const endTime = new Date(selectedDate);
      endTime.setHours(parseInt(workTime.end_time.split(':')[0], 10), parseInt(workTime.end_time.split(':')[1], 10), 0, 0);
      while (current < endTime) {
        const slotTimeStr = current.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', hour12: false });
        const appointment = appointments.find(app => {
          const appTime = new Date(app.appointment_time);
          const appTimeStr = appTime.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', hour12: false });
          return appTimeStr === slotTimeStr;
        });
        slots.push({
          time: slotTimeStr,
          status: appointment ? 'Запись' : 'Свободно',
          patient: appointment ? `${appointment.patient_last_name || ''} ${appointment.patient_first_name || ''}`.trim() : null,
          appointmentType: appointment?.appointment_type_name || null,
          visitReason: appointment?.reason || null,
          appointmentStatus: appointment ? {
            'scheduled': 'В ожидании',
            'attended': 'Принят',
            'cancelled': 'Отменен',
            'no_show': 'Не явился',
          }[appointment.status] || null : null,
        });
        current = new Date(current.getTime() + 30 * 60000);
      }
      setDaySchedule(slots);
      setLocalError(null);
    } catch (err) {
      setLocalError('Ошибка загрузки расписания на день');
      setDaySchedule([]);
    } finally {
      setLocalLoading(false);
    }
  }, [selectedDoctor, selectedDate, getDoctorWorkTimes, fetchAppointments]);

  // Эффекты для загрузки расписания
  useEffect(() => {
    if (selectedDoctor && viewMode === 'week') buildWeekSchedule();
  }, [selectedDoctor, currentWeekStart, viewMode, buildWeekSchedule]);

  useEffect(() => {
    if (selectedDoctor && selectedDate && viewMode === 'day') buildDaySchedule();
  }, [selectedDoctor, selectedDate, viewMode, buildDaySchedule]);

  // Отладочный effect для мониторинга списка врачей
  useEffect(() => {
    console.log(`Текущее количество врачей: ${doctors.length}, отфильтрованное: ${filteredDoctors.length}`);
  }, [doctors, filteredDoctors]);

  // Обработчик обновления данных
  const handleRefreshClick = () => {
    if (selectedDoctor) {
      buildWeekSchedule();
      if (selectedDate && viewMode === 'day') buildDaySchedule();
    } else {
      // Если врач не выбран, перезагружаем список врачей
      const reloadDoctors = async () => {
        try {
          setLocalLoading(true);
          const response = await AllAppointmentService.getDoctors(true);
          const doctorsList = Array.isArray(response) ? response : (response.results || []);
          setDoctors(doctorsList);
        } catch (err) {
          setLocalError('Ошибка при обновлении списка врачей');
        } finally {
          setLocalLoading(false);
        }
      };
      reloadDoctors();
    }
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 'bold', color: '#1976d2', mb: 0 }}>
          Расписание Врачей
        </Typography>
        <Button 
          variant="outlined" 
          startIcon={<RefreshIcon />} 
          onClick={handleRefreshClick}
          disabled={localLoading || loading}
        >
          Обновить данные
        </Button>
      </Box>
      
      {localError && <Alert severity="error" sx={{ mb: 2 }}>{localError}</Alert>}
      
      <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
        <DoctorFilter onChange={handleFilterChange} />
      </Paper>
      
      <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
        {localLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
            <CircularProgress />
          </Box>
        ) : filteredDoctors.length > 0 ? (
          <DoctorList
            doctors={filteredDoctors}
            selectedDoctor={selectedDoctor}
            setSelectedDoctor={setSelectedDoctor}
          />
        ) : (
          <Alert severity="info">Врачи не найдены. Проверьте условия фильтрации или обновите список.</Alert>
        )}
      </Paper>
      
      <Paper elevation={3} sx={{ p: 3 }}>
        {selectedDoctor && viewMode === 'week' && (
          <WeekSchedule
            weekSchedule={weekSchedule}
            currentWeekStart={currentWeekStart}
            setCurrentWeekStart={setCurrentWeekStart}
            setSelectedDate={setSelectedDate}
            setViewMode={setViewMode}
            onRefresh={handleRefreshClick}
          />
        )}
        {selectedDoctor && viewMode === 'day' && (
          <DaySchedule
            daySchedule={daySchedule}
            selectedDate={selectedDate}
            setViewMode={setViewMode}
          />
        )}
        {!selectedDoctor && (
          <Typography variant="body1" color="text.secondary" sx={{ mt: 2 }}>
            Выберите врача для просмотра расписания
          </Typography>
        )}
        {(localLoading || loading) && <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}><CircularProgress /></Box>}
      </Paper>
    </Container>
  );
};

export default DoctorSchedulePage; 