import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { debounce } from 'lodash';
import AllAppointmentService from '../services/for_appointments/All_Roles';
import DocAndRegAppointmentService from '../services/for_appointments/DoctorAndRegister';
import api from '../services/api';

function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay() === 0 ? 6 : d.getDay() - 1;
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

// Универсальная функция для получения id
const getId = (obj, idx) => obj.id ?? obj.pk ?? obj.uuid ?? obj.doctor_id ?? obj.user_id ?? idx;

// Кэш для данных запросов
const dataCache = {
  doctors: null,
  doctorsByDepartment: {},
  doctorsBySpecialization: {},
  workTimes: {},
  appointments: {},
  breaks: {},
  blackouts: {},
  // Метаданные кэша - время создания записей
  cacheTimestamps: {
    doctors: null,
    doctorsByDepartment: {},
    doctorsBySpecialization: {},
    workTimes: {},
    appointments: {},
    breaks: {},
    blackouts: {},
  }
};

// Время жизни кэша в миллисекундах (5 минут)
const CACHE_TTL = 5 * 60 * 1000;

// Функция для проверки актуальности кэша
const isCacheValid = (cacheKey, itemKey = null) => {
  const timestamp = itemKey 
    ? dataCache.cacheTimestamps[cacheKey][itemKey]
    : dataCache.cacheTimestamps[cacheKey];

  if (!timestamp) return false;
  
  // Проверяем, не истекло ли время жизни кэша
  return (Date.now() - timestamp) < CACHE_TTL;
};

// Очистка кэша
const clearCache = () => {
  // Очищаем данные кэша
  dataCache.doctors = null;
  dataCache.doctorsByDepartment = {};
  dataCache.doctorsBySpecialization = {};
  dataCache.workTimes = {};
  dataCache.appointments = {};
  dataCache.breaks = {};
  dataCache.blackouts = {};
  
  // Очищаем временные метки
  dataCache.cacheTimestamps.doctors = null;
  dataCache.cacheTimestamps.doctorsByDepartment = {};
  dataCache.cacheTimestamps.doctorsBySpecialization = {};
  dataCache.cacheTimestamps.workTimes = {};
  dataCache.cacheTimestamps.appointments = {};
  dataCache.cacheTimestamps.breaks = {};
  dataCache.cacheTimestamps.blackouts = {};
  
  console.log('Кэш данных расписания очищен');
};

const useDoctorSchedule = () => {
  // Фильтры
  const [filters, setFilters] = useState({
    department: '',
    specialization: '',
    name: ''
  });

  // Врачи
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  // Расписание
  const [currentWeekStart, setCurrentWeekStart] = useState(startOfWeek(new Date()));
  const [weekSchedule, setWeekSchedule] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [daySchedule, setDaySchedule] = useState([]);
  const [viewMode, setViewMode] = useState('week');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Ref для отслеживания текущих запросов
  const requestsInProgressRef = useRef({});
  
  // Функция для обновления кэша
  const refreshData = useCallback(() => {
    // Если выбран врач, обновляем данные для него
    if (selectedDoctor) {
      const doctorId = selectedDoctor.id || selectedDoctor.doctor_id;
      
      // Удаляем кэшированные данные для этого врача
      delete dataCache.workTimes[doctorId];
      delete dataCache.breaks[doctorId];
      delete dataCache.blackouts[doctorId];
      delete dataCache.cacheTimestamps.workTimes[doctorId];
      delete dataCache.cacheTimestamps.breaks[doctorId];
      delete dataCache.cacheTimestamps.blackouts[doctorId];
      
      // Очищаем кэш приемов для всех недель этого врача
      Object.keys(dataCache.appointments).forEach(key => {
        if (key.startsWith(doctorId)) {
          delete dataCache.appointments[key];
          delete dataCache.cacheTimestamps.appointments[key];
        }
      });
      
      console.log(`Кэш данных обновлен для врача ID=${doctorId}`);
      
      // Перезагружаем данные для текущего представления
      if (viewMode === 'week') {
        fetchWeekSchedule(true);
      } else if (viewMode === 'day' && selectedDate) {
        fetchDaySchedule(true);
      }
    }
  }, [selectedDoctor, viewMode, selectedDate]);

  // Обработчик изменения фильтров из DoctorFilter
  const handleFilterChange = (newFilters) => {
    console.log('Получены новые фильтры:', newFilters);
    setFilters(newFilters);
  };

  // Функция для получения врачей с кэшированием
  const fetchDoctorsWithCache = async (type, id, forceRefresh = false) => {
    // Уникальный ключ для текущего запроса
    const requestKey = `${type}_${id || 'all'}`;
    
    // Проверяем, не выполняется ли уже такой запрос
    if (requestsInProgressRef.current[requestKey]) {
      console.log(`Запрос ${requestKey} уже выполняется, пропускаем дублирование`);
      return;
    }
    
    try {
      // Помечаем, что запрос выполняется
      requestsInProgressRef.current[requestKey] = true;
      
        setLoading(true);
      let doctorsList;
      
      if (type === 'specialization' && id) {
        // Проверяем кэш для специализации
        if (!forceRefresh && dataCache.doctorsBySpecialization[id] && isCacheValid('doctorsBySpecialization', id)) {
          console.log(`Используем кэшированные данные для врачей по специализации ID=${id}`);
          doctorsList = dataCache.doctorsBySpecialization[id];
        } else {
          console.log(`Запрос врачей по специализации ID=${id}`);
          doctorsList = await AllAppointmentService.getDoctorsBySpecialization(id, { detailed: true });
          // Сохраняем в кэш
          dataCache.doctorsBySpecialization[id] = doctorsList;
          dataCache.cacheTimestamps.doctorsBySpecialization[id] = Date.now();
        }
      } else if (type === 'department' && id) {
        // Проверяем кэш для отделения
        if (!forceRefresh && dataCache.doctorsByDepartment[id] && isCacheValid('doctorsByDepartment', id)) {
          console.log(`Используем кэшированные данные для врачей по отделению ID=${id}`);
          doctorsList = dataCache.doctorsByDepartment[id];
        } else {
          console.log(`Запрос врачей по отделению ID=${id}`);
          doctorsList = await AllAppointmentService.getDoctorsByDepartment(id, { detailed: true });
          // Сохраняем в кэш
          dataCache.doctorsByDepartment[id] = doctorsList;
          dataCache.cacheTimestamps.doctorsByDepartment[id] = Date.now();
        }
      } else {
        // Проверяем кэш для всех врачей
        if (!forceRefresh && dataCache.doctors && isCacheValid('doctors')) {
          console.log('Используем кэшированные данные для всех врачей');
          doctorsList = dataCache.doctors;
        } else {
          console.log('Запрос всех врачей');
          doctorsList = await AllAppointmentService.getDoctors(true);
          // Сохраняем в кэш
          dataCache.doctors = doctorsList;
          dataCache.cacheTimestamps.doctors = Date.now();
        }
      }
      
      console.log('Получены врачи:', doctorsList);
      setDoctors(Array.isArray(doctorsList) ? doctorsList : doctorsList.results || []);
        setError(null);
      } catch (err) {
        console.error('Ошибка загрузки врачей:', err);
        setError('Не удалось загрузить список врачей');
        setDoctors([]);
      } finally {
        setLoading(false);
      // Удаляем отметку о выполнении запроса
      delete requestsInProgressRef.current[requestKey];
    }
  };

  // Эффект для загрузки врачей при изменении фильтров
  useEffect(() => {
    // Сбрасываем выбранного врача при смене фильтров
    setSelectedDoctor(null);
    
    if (filters.specialization) {
      fetchDoctorsWithCache('specialization', filters.specialization);
    } else if (filters.department) {
      fetchDoctorsWithCache('department', filters.department);
    } else {
      fetchDoctorsWithCache('all');
    }
  }, [filters.department, filters.specialization]);

  // Фильтрация врачей по ФИО с использованием useMemo
  const filteredDoctors = useMemo(() => {
    if (!filters.name.trim()) return doctors;
    
    const needle = filters.name.toLowerCase();
    return doctors.filter((doctor) => {
      const fullName = `${doctor.last_name || ''} ${doctor.first_name || ''} ${doctor.patronymic || ''}`.toLowerCase();
      return fullName.includes(needle);
    });
  }, [doctors, filters.name]);

  // Загрузка расписания недели с кэшированием
  const fetchWeekSchedule = useCallback(async (forceRefresh = false) => {
    if (!selectedDoctor) return;
    try {
      setLoading(true);
      const doctorId = selectedDoctor.id || selectedDoctor.doctor_id;
      const startDateStr = currentWeekStart.toISOString().slice(0, 10);
      const endDate = new Date(currentWeekStart);
      endDate.setDate(currentWeekStart.getDate() + 6);
      const endDateStr = endDate.toISOString().slice(0, 10);

      // Получаем рабочие часы
      let workTimes;
      if (!forceRefresh && dataCache.workTimes[doctorId] && isCacheValid('workTimes', doctorId)) {
        workTimes = dataCache.workTimes[doctorId];
      } else {
        try {
          const response = await api.get(`/api/appointments/doctors/${doctorId}/work-times/`);
          workTimes = Array.isArray(response.data) ? response.data : (response.data && response.data.results ? response.data.results : []);
        } catch (error) {
          workTimes = [];
        }
        // Гарантируем массив
        if (workTimes && workTimes.results) workTimes = workTimes.results;
        dataCache.workTimes[doctorId] = workTimes;
        dataCache.cacheTimestamps.workTimes[doctorId] = Date.now();
      }
      if (workTimes && workTimes.results) workTimes = workTimes.results;

      // Получаем записи на приём
      const weekKey = `${doctorId}_${startDateStr}_${endDateStr}`;
      let appointmentsData;
      if (!forceRefresh && dataCache.appointments[weekKey] && isCacheValid('appointments', weekKey)) {
        appointmentsData = dataCache.appointments[weekKey];
      } else {
        try {
          const response = await api.get('/api/appointments/appointments/', { params: { doctor_id: doctorId, date__gte: startDateStr, date__lte: endDateStr } });
          appointmentsData = response.data;
        } catch (error) {
          appointmentsData = { results: [] };
        }
        dataCache.appointments[weekKey] = appointmentsData;
        dataCache.cacheTimestamps.appointments[weekKey] = Date.now();
      }
      let appointments = Array.isArray(appointmentsData) ? appointmentsData : (appointmentsData.results || []);
      if (appointments && appointments.results) appointments = appointments.results;

      // Формируем расписание недели
      const week = [];
      for (let i = 0; i < 7; i++) {
        const currentDate = new Date(currentWeekStart);
        currentDate.setDate(currentWeekStart.getDate() + i);
        const dateStr = currentDate.toISOString().slice(0, 10);
        const dayOfWeek = (currentDate.getDay() + 6) % 7;
        if (dayOfWeek === 5 || dayOfWeek === 6) {
          week.push({ date: currentDate, status: 'Выходной день' });
          continue;
        }
        const workTime = (workTimes || []).find(wt => wt.day_of_week === dayOfWeek);
        if (!workTime) {
          week.push({ date: currentDate, status: 'Нерабочий день' });
          continue;
        }
        const dayApps = appointments.filter((app) => {
          const appDate = app.appointment_time ? new Date(app.appointment_time) : (app.date ? new Date(app.date) : null);
          if (!appDate) return false;
          return appDate.toISOString().slice(0, 10) === dateStr;
        });
        week.push({ date: currentDate, status: dayApps.length > 0 ? 'Есть записи' : 'Нет записей' });
      }
      setWeekSchedule(week);
      setError(null);
    } catch (err) {
      setError('Не удалось загрузить расписание');
      setWeekSchedule([]);
    } finally {
      setLoading(false);
    }
  }, [selectedDoctor, currentWeekStart]);

  // Эффект для загрузки расписания недели при выборе врача или изменении недели
  useEffect(() => {
    if (selectedDoctor) {
      fetchWeekSchedule();
    }
  }, [selectedDoctor, currentWeekStart, fetchWeekSchedule]);

  // Загрузка расписания на день с кэшированием
  const fetchDaySchedule = useCallback(async (forceRefresh = false) => {
    if (!selectedDoctor || !selectedDate || viewMode !== 'day') return;
    try {
      setLoading(true);
      const doctorId = selectedDoctor.id || selectedDoctor.doctor_id;
      const dateStr = selectedDate.toISOString().slice(0, 10);
      const dayOfWeek = (selectedDate.getDay() + 6) % 7;
      if (dayOfWeek === 5 || dayOfWeek === 6) {
        setDaySchedule([]);
        setError(null);
        setLoading(false);
        return;
      }
      // Получаем рабочие часы
      let workTimes;
      if (!forceRefresh && dataCache.workTimes[doctorId] && isCacheValid('workTimes', doctorId)) {
        workTimes = dataCache.workTimes[doctorId];
      } else {
        try {
          const response = await api.get(`/api/appointments/doctors/${doctorId}/work-times/`);
          workTimes = Array.isArray(response.data) ? response.data : (response.data && response.data.results ? response.data.results : []);
        } catch (error) {
          workTimes = [];
        }
        if (workTimes && workTimes.results) workTimes = workTimes.results;
        dataCache.workTimes[doctorId] = workTimes;
        dataCache.cacheTimestamps.workTimes[doctorId] = Date.now();
      }
      if (workTimes && workTimes.results) workTimes = workTimes.results;
      const workTime = (workTimes || []).find((wt) => wt.day_of_week === dayOfWeek);
      if (!workTime) {
        setDaySchedule([]);
        setError(null);
        setLoading(false);
        return;
      }
      // Получаем записи на этот день
      const dayKey = `${doctorId}_${dateStr}_day`;
      let appointmentsData;
      if (!forceRefresh && dataCache.appointments[dayKey] && isCacheValid('appointments', dayKey)) {
        appointmentsData = dataCache.appointments[dayKey];
      } else {
        try {
          const response = await api.get('/api/appointments/appointments/', { params: { doctor_id: doctorId, date: dateStr } });
          appointmentsData = response.data;
        } catch (error) {
          appointmentsData = { results: [] };
        }
        dataCache.appointments[dayKey] = appointmentsData;
        dataCache.cacheTimestamps.appointments[dayKey] = Date.now();
      }
      let appointments = Array.isArray(appointmentsData) ? appointmentsData : (appointmentsData.results || []);
      if (appointments && appointments.results) appointments = appointments.results;
      // Получаем перерывы
      let breaksData;
      if (!forceRefresh && dataCache.breaks[doctorId] && isCacheValid('breaks', doctorId)) {
        breaksData = dataCache.breaks[doctorId];
      } else {
        try {
          const response = await api.get('/api/appointments/breaks/', { params: { doctor_id: doctorId, day_of_week: dayOfWeek } });
          breaksData = Array.isArray(response.data) ? response.data : (response.data && response.data.results ? response.data.results : []);
        } catch (error) {
          breaksData = [];
        }
        if (breaksData && breaksData.results) breaksData = breaksData.results;
        dataCache.breaks[doctorId] = breaksData;
        dataCache.cacheTimestamps.breaks[doctorId] = Date.now();
      }
      if (breaksData && breaksData.results) breaksData = breaksData.results;
      // Обработка полученных данных
      const breaks = Array.isArray(breaksData) ? breaksData : (breaksData.results || []);
      // Генерируем слоты времени с интервалом 30 минут
      const slots = [];
      const start = workTime.start_time;
      const end = workTime.end_time;
      if (!start || !end) {
        setDaySchedule([]);
        setError(null);
        setLoading(false);
        return;
      }
      let current = new Date(selectedDate);
      try {
        current.setHours(parseInt(start.split(':')[0], 10), parseInt(start.split(':')[1], 10), 0, 0);
        const endTime = new Date(selectedDate);
        endTime.setHours(parseInt(end.split(':')[0], 10), parseInt(end.split(':')[1], 10), 0, 0);
        while (current < endTime) {
          const timeStr = current.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
          const isBreak = breaks.some((br) => {
            if (!br.start_time || !br.end_time || br.day_of_week !== dayOfWeek) return false;
            const brStart = new Date(selectedDate);
            brStart.setHours(parseInt(br.start_time.split(':')[0], 10), parseInt(br.start_time.split(':')[1], 10), 0, 0);
            const brEnd = new Date(selectedDate);
            brEnd.setHours(parseInt(br.end_time.split(':')[0], 10), parseInt(br.end_time.split(':')[1], 10), 0, 0);
            return current >= brStart && current < brEnd;
          });
          const appointment = appointments.find((app) => {
            if (!app.appointment_time) return false;
            const appTime = new Date(app.appointment_time);
            return appTime.getHours() === current.getHours() && appTime.getMinutes() === current.getMinutes();
          });
          slots.push({
            time: timeStr,
            status: isBreak ? 'Обеденный перерыв' : appointment ? 'Запись' : 'Свободно',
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
        setError(null);
      } catch (error) {
        setError('Ошибка при создании расписания на день');
        setDaySchedule([]);
      } finally {
        setLoading(false);
      }
    } catch (err) {
      setError('Не удалось загрузить расписание на день');
      setDaySchedule([]);
      setLoading(false);
    }
  }, [selectedDoctor, selectedDate, viewMode]);

  // Эффект для загрузки расписания на день
  useEffect(() => {
    if (selectedDoctor && selectedDate && viewMode === 'day') {
      fetchDaySchedule();
    }
  }, [selectedDoctor, selectedDate, viewMode, fetchDaySchedule]);

  return {
    handleFilterChange,
    doctors: filteredDoctors,
    selectedDoctor,
    setSelectedDoctor,
    currentWeekStart,
    setCurrentWeekStart,
    weekSchedule,
    selectedDate,
    setSelectedDate,
    daySchedule,
    viewMode,
    setViewMode,
    loading,
    error,
    refreshData,
    clearCache
  };
};

export default useDoctorSchedule; 