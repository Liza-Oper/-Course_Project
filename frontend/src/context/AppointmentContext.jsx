import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import AllAppointmentService from '../services/for_appointments/All_Roles';
import PatientAndRegisterAppointmentService from '../services/for_appointments/PatientAndRegister';
import DocAndRegAppointmentService from '../services/for_appointments/DoctorAndRegister';
import PatientAppointmentService from '../services/for_appointments/Patient';
import DoctorAppointmentService from '../services/for_appointments/Doctor';
import { useApp } from './AppContext';
import { useAuth } from './AuthContext';

const AppointmentContext = createContext();

export const useAppointment = () => useContext(AppointmentContext);

// Глобальный кэш для данных из API
const apiCache = {
  departments: null,
  specializations: null,
  doctors: null,
  appointments: {},
  appointmentTypes: null,
  notifications: {},
  userAppointments: {}
};

export const AppointmentProvider = ({ children }) => {
  const { addNotification, withLoading } = useApp();
  const { currentUser, isPatient, isDoctor } = useAuth();
  
  const [appointments, setAppointments] = useState([]);
  const [myAppointments, setMyAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasAppointmentsError, setHasAppointmentsError] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [registrarNotifications, setRegistrarNotifications] = useState([]);
  const [registrarUnreadCount, setRegistrarUnreadCount] = useState(0);
  const [appointmentTypes, setAppointmentTypes] = useState([]);
  
  // Ref для отслеживания текущих запросов
  const requestsInProgressRef = useRef({});
  
  // Загрузка списка записей на прием
  const fetchAppointments = useCallback(async (params = {}) => {
    // Генерируем ключ для запроса на основе параметров
    const paramKey = JSON.stringify(params || {});
    const requestKey = `appointments_${paramKey}`;
    
    // Проверяем, не выполняется ли уже такой запрос
    if (requestsInProgressRef.current[requestKey]) {
      console.log(`[AppointmentContext] fetchAppointments: запрос с параметрами ${paramKey} уже выполняется, ожидаем`);
      // Ждем завершения и возвращаем результат из кэша
      return apiCache.appointments[paramKey] || [];
    }
    
    try {
      requestsInProgressRef.current[requestKey] = true;
      setLoading(true);
      setError(null);
      
      // Проверяем кэш
      if (apiCache.appointments[paramKey]) {
        console.log(`[AppointmentContext] fetchAppointments: использую кэшированные данные для параметров ${paramKey}`);
        setAppointments(apiCache.appointments[paramKey]);
        return apiCache.appointments[paramKey];
      }
      
      console.log(`[AppointmentContext] fetchAppointments: запрос с параметрами ${paramKey}`);
      const data = await DocAndRegAppointmentService.getAllAppointments(params);
      
      // Сохраняем в кэш и состояние
      apiCache.appointments[paramKey] = data;
      setAppointments(data);
      return data;
    } catch (err) {
      console.error('Ошибка при получении записей:', err);
      setError('Не удалось загрузить список записей');
      addNotification('Не удалось загрузить список записей', 'error');
      return [];
    } finally {
      setLoading(false);
      delete requestsInProgressRef.current[requestKey];
    }
  }, [addNotification]);
  
  // Загрузка списка записей текущего пользователя
  const fetchMyAppointments = useCallback(async (params = {}) => {
    if (!currentUser || hasAppointmentsError) {
      console.log('[AppointmentContext] fetchMyAppointments: currentUser не определен или есть ошибка, возвращаю пустой массив');
      return [];
    }
    
    // Генерируем ключ для запроса на основе параметров и пользователя
    const userId = currentUser.user_id || 'default';
    const paramKey = `${userId}_${JSON.stringify(params || {})}`;
    const requestKey = `myAppointments_${paramKey}`;
    
    // Проверяем, не выполняется ли уже такой запрос
    if (requestsInProgressRef.current[requestKey]) {
      console.log(`[AppointmentContext] fetchMyAppointments: запрос с параметрами ${paramKey} уже выполняется, ожидаем`);
      // Ждем завершения и возвращаем результат из кэша
      return apiCache.userAppointments[paramKey] || [];
    }
    
    try {
      requestsInProgressRef.current[requestKey] = true;
      setLoading(true);
      setError(null);
      console.log('[AppointmentContext] fetchMyAppointments: начало загрузки для пользователя:', currentUser);
      console.log('[AppointmentContext] fetchMyAppointments: параметры запроса:', params);
      
      // Проверяем кэш
      if (apiCache.userAppointments[paramKey]) {
        console.log(`[AppointmentContext] fetchMyAppointments: использую кэшированные данные для параметров ${paramKey}`);
        setMyAppointments(apiCache.userAppointments[paramKey]);
        return apiCache.userAppointments[paramKey];
      }
      
      let data = [];
      
      if (isPatient()) {
        try {
          console.log('[AppointmentContext] fetchMyAppointments: загрузка для пациента');
          data = await PatientAppointmentService.getPatientAppointments(params);
          console.log('[AppointmentContext] fetchMyAppointments: получены данные пациента:', data);
        } catch (err) {
          console.log('AppointmentContext: Ошибка получения приемов пациента', err);
          setHasAppointmentsError(true);
          if (err.response && err.response.status === 404) {
            setMyAppointments([]);
            return [];
          }
          throw err;
        }
      } else if (isDoctor()) {
        try {
          console.log('[AppointmentContext] fetchMyAppointments: загрузка для врача');
          data = await DoctorAppointmentService.getDoctorAppointments(params);
          console.log('[AppointmentContext] fetchMyAppointments: получены данные врача:', data);
        } catch (err) {
          console.log('AppointmentContext: Ошибка получения приемов врача', err);
          setHasAppointmentsError(true);
          if (err.response && err.response.status === 404) {
            setMyAppointments([]);
            return [];
          }
          throw err;
        }
      }
      
      console.log('[AppointmentContext] fetchMyAppointments: установка данных в состояние:', data);
      // Сохраняем в кэш и состояние
      apiCache.userAppointments[paramKey] = data || [];
      setMyAppointments(data || []);
      return data;
    } catch (err) {
      console.error('Ошибка при получении моих записей:', err);
      setError('Не удалось загрузить список ваших записей');
      addNotification('Не удалось загрузить список ваших записей', 'error');
      setMyAppointments([]);
      return [];
    } finally {
      setLoading(false);
      delete requestsInProgressRef.current[requestKey];
    }
  }, [currentUser, isPatient, isDoctor, addNotification, hasAppointmentsError]);
  
  // Создание новой записи на прием
  const createAppointment = useCallback(async (appointmentData) => {
    try {
      setError(null);
      console.log('[AppointmentContext] createAppointment: Создание новой заявки на приём:', appointmentData);
      
      // Отправляем запрос на создание записи
      // Статус 'pending' будет установлен на бэкенде автоматически
      const result = await withLoading(() => PatientAndRegisterAppointmentService.createAppointment(appointmentData));
      
      // Отладка
      console.log('[AppointmentContext] createAppointment: Ответ от сервера:', result);
      console.log('[AppointmentContext] createAppointment: myAppointments before update:', myAppointments);
      
      // Обновляем список записей
      setMyAppointments(prev => {
        console.log('[AppointmentContext] createAppointment: prev value:', prev);
        // Проверяем, что prev существует и является массивом
        if (!prev || !Array.isArray(prev)) {
          console.log('[AppointmentContext] createAppointment: prev is not valid array, creating new array');
          return [result];
        }
        
        // Безопасное добавление нового элемента в начало массива
        return [result, ...prev];
      });
      
      addNotification('Запись на прием успешно создана и отправлена на рассмотрение', 'success');
      return result;
    } catch (err) {
      console.error('Ошибка при создании записи:', err);
      setError('Не удалось создать запись на прием');
      addNotification('Не удалось создать запись на прием', 'error');
      throw err;
    }
  }, [withLoading, addNotification, myAppointments]);
  
  // Отмена записи на прием
  const cancelAppointment = useCallback(async (appointmentId, cancelData = {}) => {
    console.log('cancelAppointment из контекста вызван', appointmentId, cancelData);
    return withLoading(async () => {
      try {
        setError(null);
        console.log('[AppointmentContext] cancelAppointment: Отмена записи:', appointmentId, cancelData);
        const response = await AllAppointmentService.cancelAppointment(appointmentId, cancelData);
        console.log('[AppointmentContext] cancelAppointment: Ответ от сервера:', response);
        setMyAppointments(prev => {
          if (!Array.isArray(prev) || prev.length === 0) return []; 
          return prev.map(app =>
            app.appointment_id === appointmentId || app.id === appointmentId
              ? { ...app, status: 'cancelled', comment: cancelData.reason } 
              : app
          );
        });
        setAppointments(prev => {
          if (!Array.isArray(prev) || prev.length === 0) return prev;
          return prev.map(app =>
            app.appointment_id === appointmentId || app.id === appointmentId
              ? { ...app, status: 'cancelled', comment: cancelData.reason } 
              : app
          );
        });
        addNotification('Запись отклонена и не будет добавлена в расписание', 'success');
        return true;
      } catch (err) {
        console.error('Ошибка при отмене записи:', err);
        setError('Не удалось отменить запись');
        addNotification('Не удалось отменить запись', 'error');
        return false;
      }
    });
  }, [withLoading, addNotification]);

  // Подтверждение записи на прием (для регистраторов)
  const confirmAppointment = useCallback(async (appointmentId) => {
    return withLoading(async () => {
      try {
        setError(null);
        console.log('[AppointmentContext] confirmAppointment: Подтверждение записи с ID:', appointmentId);
        console.log('[AppointmentContext] Перед вызовом DocAndRegAppointmentService.confirmAppointment');
        const response = await DocAndRegAppointmentService.confirmAppointment(appointmentId);
        console.log('[AppointmentContext] После вызова DocAndRegAppointmentService.confirmAppointment');
        console.log('[AppointmentContext] confirmAppointment: Ответ от сервера:', response);
        
        // Обновляем список записей - изменяем статус на "scheduled" вместо "confirmed"
        setMyAppointments(prev => {
          if (!Array.isArray(prev)) return [];
          if (prev.length === 0) return [];
          return prev.map(app => 
            app.appointment_id === appointmentId || app.id === appointmentId
              ? { ...app, status: 'scheduled' } 
              : app
          );
        });
        
        // Обновляем общий список записей если он загружен
        setAppointments(prev => {
          if (!Array.isArray(prev) || prev.length === 0) return prev;
          return prev.map(app => 
            app.appointment_id === appointmentId || app.id === appointmentId
              ? { ...app, status: 'scheduled' } 
              : app
          );
        });
        
        addNotification('Запись подтверждена и добавлена в расписание', 'success');
        return true;
      } catch (err) {
        console.error('Ошибка при подтверждении записи:', err);
        setError('Не удалось подтвердить запись');
        addNotification('Не удалось подтвердить запись', 'error');
        return false;
      }
    });
  }, [withLoading, addNotification]);

  // Перенос записи на другую дату/время
  const rescheduleAppointment = useCallback(async (appointmentId, rescheduleData) => {
    return withLoading(async () => {
      try {
        setError(null);
        const result = await AllAppointmentService.rescheduleAppointment(appointmentId, rescheduleData);
        
        // Обновляем список записей
        setMyAppointments(prev => {
          if (!Array.isArray(prev)) return [result];
          const updatedAppointments = prev.filter(app => 
            (app.appointment_id !== appointmentId && app.id !== appointmentId)
          );
          return [result, ...updatedAppointments];
        });
        
        addNotification('Запись успешно перенесена', 'success');
        return result;
      } catch (err) {
        console.error('Ошибка при переносе записи:', err);
        setError('Не удалось перенести запись');
        addNotification('Не удалось перенести запись', 'error');
        return false;
      }
    });
  }, [withLoading, addNotification]);

  // Получение доступных слотов для записи
  const getAvailableSlots = useCallback(async (doctorId, date) => {
    return withLoading(async () => {
      try {
        setError(null);
        const slots = await PatientAndRegisterAppointmentService.getAvailableSlots(doctorId, date);
        return slots;
      } catch (err) {
        console.error('Ошибка при получении доступных слотов:', err);
        setError('Не удалось получить список доступных слотов');
        addNotification('Не удалось получить список доступных слотов', 'error');
        return [];
      }
    });
  }, [withLoading, addNotification]);

  // Получение списка врачей
  const getDoctors = useCallback(async (params = {}) => {
    const requestKey = `doctors_${JSON.stringify(params || {})}`;
    
    // Проверяем, не выполняется ли уже такой запрос
    if (requestsInProgressRef.current[requestKey]) {
      console.log(`[AppointmentContext] getDoctors: запрос с параметрами ${JSON.stringify(params)} уже выполняется, ожидаем`);
      // Ждем завершения и возвращаем результат из кэша
      return apiCache.doctors || [];
    }
    
    return withLoading(async () => {
      try {
        requestsInProgressRef.current[requestKey] = true;
        setError(null);
        
        // Используем кэш, если запрос был без параметров
        if (Object.keys(params).length === 0 && apiCache.doctors) {
          console.log('[AppointmentContext] getDoctors: использую кэшированные данные');
          return apiCache.doctors;
        }
        
        console.log('[AppointmentContext] getDoctors: запрос списка врачей');
        const doctors = await AllAppointmentService.getDoctors(params);
        
        // Кэшируем только полный список врачей без фильтров
        if (Object.keys(params).length === 0) {
          apiCache.doctors = doctors;
        }
        
        return doctors;
      } catch (err) {
        console.error('Ошибка при получении списка врачей:', err);
        setError('Не удалось получить список врачей');
        addNotification('Не удалось получить список врачей', 'error');
        return [];
      } finally {
        delete requestsInProgressRef.current[requestKey];
      }
    });
  }, [withLoading, addNotification]);

  // Получение списка пациентов
  const getPatients = useCallback(async (params = {}) => {
    return withLoading(async () => {
      try {
        setError(null);
        // Если есть функция получения пациентов в сервисе - используем ее
        if (typeof DocAndRegAppointmentService.getPatients === 'function') {
          const patients = await DocAndRegAppointmentService.getPatients(params);
          return patients;
        } else {
          // Если функции нет - возвращаем пустой массив
          console.error('Функция получения пациентов не найдена в appointmentService');
          return [];
        }
      } catch (err) {
        console.error('Ошибка при получении списка пациентов:', err);
        setError('Не удалось получить список пациентов');
        addNotification('Не удалось получить список пациентов', 'error');
        return [];
      }
    });
  }, [withLoading, addNotification]);

  // Загрузка уведомлений пользователя
  const fetchNotifications = useCallback(async () => {
    if (!currentUser) {
      console.log(`[AppointmentContext] fetchNotifications: currentUser не определен, возвращаю пустой массив`);
      return [];
    }
    
    const userId = currentUser.user_id || 'default';
    const requestKey = `notifications_${userId}`;
    
    // Проверяем, не выполняется ли уже такой запрос
    if (requestsInProgressRef.current[requestKey]) {
      console.log(`[AppointmentContext] fetchNotifications: запрос для пользователя ${userId} уже выполняется, ожидаем`);
      // Ждем завершения и возвращаем результат из кэша
      return apiCache.notifications[userId] || [];
    }
    
    try {
      requestsInProgressRef.current[requestKey] = true;
      
      // Проверяем кэш
      if (apiCache.notifications[userId]) {
        console.log(`[AppointmentContext] fetchNotifications: использую кэшированные уведомления для пользователя ${userId}`);
        const notificationsArray = apiCache.notifications[userId];
        setNotifications(notificationsArray);
        setUnreadNotificationsCount(notificationsArray.filter(notification => !notification.read).length);
        return notificationsArray;
      }
      
      console.log(`[AppointmentContext] fetchNotifications: запрос уведомлений для пользователя ${userId}`);
      const data = await AllAppointmentService.getUserNotifications();
      
      // Убедимся, что data это массив, иначе инициализируем его как пустой массив
      const notificationsArray = Array.isArray(data) ? data : [];
      
      // Сохраняем в кэш и состояние
      apiCache.notifications[userId] = notificationsArray;
      setNotifications(notificationsArray);
      
      // Подсчитываем количество непрочитанных уведомлений
      const unreadCount = notificationsArray.filter(notification => !notification.read).length;
      setUnreadNotificationsCount(unreadCount);
      
      return notificationsArray;
    } catch (err) {
      console.error('Ошибка при получении уведомлений:', err);
      setNotifications([]);
      setUnreadNotificationsCount(0);
      return [];
    } finally {
      delete requestsInProgressRef.current[requestKey];
    }
  }, [currentUser]);

  // Отметка уведомления как прочитанного
  const markNotificationAsRead = useCallback(async (notificationId) => {
    try {
      await AllAppointmentService.markNotificationAsRead(notificationId);
      
      // Обновляем список уведомлений
      setNotifications(prev => 
        prev.map(notification => 
          notification.id === notificationId 
            ? { ...notification, read: true } 
            : notification
        )
      );
      
      // Пересчитываем количество непрочитанных уведомлений
      setUnreadNotificationsCount(prev => Math.max(0, prev - 1));
      
      return true;
    } catch (err) {
      console.error('Ошибка при отметке уведомления как прочитанного:', err);
      return false;
    }
  }, []);

  // Отметка всех уведомлений как прочитанных
  const markAllNotificationsAsRead = useCallback(async () => {
    try {
      await AllAppointmentService.markAllNotificationsAsRead();
      
      // Обновляем список уведомлений
      setNotifications(prev => 
        prev.map(notification => ({ ...notification, read: true }))
      );
      
      // Сбрасываем счетчик непрочитанных уведомлений
      setUnreadNotificationsCount(0);
      
      return true;
    } catch (err) {
      console.error('Ошибка при отметке всех уведомлений как прочитанных:', err);
      return false;
    }
  }, []);
  
  // Загрузка уведомлений о приёмах для регистратора
  const fetchRegistrarNotifications = useCallback(async () => {
    try {
      const data = await AllAppointmentService.getAppointmentNotifications();
      // Исправление: поддержка формата { results: [...] } и массива
      const notificationsArray = Array.isArray(data)
        ? data
        : (Array.isArray(data.results) ? data.results : []);
      setRegistrarNotifications(notificationsArray);
      setRegistrarUnreadCount(notificationsArray.filter(n => !n.is_read).length);
      return notificationsArray;
    } catch (err) {
      console.error('Ошибка при получении уведомлений о приёмах:', err);
      setRegistrarNotifications([]);
      setRegistrarUnreadCount(0);
      return [];
    }
  }, []);

  // Отметить уведомление о приёме как прочитанное
  const markRegistrarNotificationAsRead = useCallback(async (notificationId) => {
    try {
      await AllAppointmentService.markAppointmentNotificationAsRead(notificationId);
      setRegistrarNotifications(prev =>
        prev.map(n => n.notification_id === notificationId ? { ...n, is_read: true } : n)
      );
      setRegistrarUnreadCount(prev => Math.max(0, prev - 1));
      return true;
    } catch (err) {
      console.error('Ошибка при отметке уведомления о приёме как прочитанного:', err);
      return false;
    }
  }, []);
  
  // Отметить все уведомления о приёмах как прочитанные
  const markAllRegistrarNotificationsAsRead = useCallback(async () => {
    try {
      await AllAppointmentService.markAllAppointmentNotificationsAsRead();
      
      // Обновляем все уведомления как прочитанные
      setRegistrarNotifications(prev => 
        prev.map(notification => ({ ...notification, is_read: true }))
      );
      
      // Сбрасываем счетчик непрочитанных уведомлений
      setRegistrarUnreadCount(0);
      
      return true;
    } catch (err) {
      console.error('Ошибка при отметке всех уведомлений как прочитанных:', err);
      return false;
    }
  }, []);
  
  // Получение типов приемов
  const getAppointmentTypes = useCallback(async () => {
    const requestKey = 'appointmentTypes';
    
    // Проверяем, не выполняется ли уже такой запрос
    if (requestsInProgressRef.current[requestKey]) {
      console.log('[AppointmentContext] getAppointmentTypes: запрос уже выполняется, ожидаем');
      // Ждем завершения и возвращаем результат из кэша
      return apiCache.appointmentTypes || [];
    }
    
    return withLoading(async () => {
      try {
        requestsInProgressRef.current[requestKey] = true;
        setError(null);
        
        // Проверяем кэш
        if (apiCache.appointmentTypes) {
          console.log('[AppointmentContext] getAppointmentTypes: использую кэшированные типы приемов');
          setAppointmentTypes(apiCache.appointmentTypes);
          return apiCache.appointmentTypes;
        }
        
        console.log('[AppointmentContext] getAppointmentTypes: запрос типов приемов');
        const types = await AllAppointmentService.getAppointmentTypes();
        
        // Сохраняем в кэш и состояние
        apiCache.appointmentTypes = types;
        setAppointmentTypes(types);
        
        return types;
      } catch (err) {
        console.error('Ошибка при получении типов приемов:', err);
        setError('Не удалось получить список типов приемов');
        addNotification('Не удалось получить список типов приемов', 'error');
        return [];
      } finally {
        delete requestsInProgressRef.current[requestKey];
      }
    });
  }, [withLoading, addNotification]);

  // Получение графика работы врача
  const getDoctorWorkTimes = useCallback(async (doctorId) => {
    return withLoading(async () => {
      try {
        setError(null);
        
        // Если doctorId не указан, пытаемся получить его из контекста
        if (!doctorId && currentUser && currentUser.role === 'doctor' && currentUser.id) {
          doctorId = currentUser.id;
        }
        
        if (!doctorId) {
          // Если doctorId не найден, используем демо-данные
          console.log('Возвращаем демо-данные для графика работы врача');
          return [
            { day_of_week: 0, day_name: 'Понедельник', start_time: '09:00:00', end_time: '18:00:00' },
            { day_of_week: 1, day_name: 'Вторник', start_time: '09:00:00', end_time: '18:00:00' },
            { day_of_week: 2, day_name: 'Среда', start_time: '09:00:00', end_time: '18:00:00' },
            { day_of_week: 3, day_name: 'Четверг', start_time: '09:00:00', end_time: '18:00:00' },
            { day_of_week: 4, day_name: 'Пятница', start_time: '09:00:00', end_time: '16:00:00' },
          ];
        }
        
        // Пытаемся получить данные с бэкенда, если API поддерживается
        try {
          const workTimes = await DocAndRegAppointmentService.getDoctorWorkTimes(doctorId);
          return workTimes;
        } catch (err) {
          console.error('Ошибка при получении графика работы врача с сервера:', err);
          
          // Возвращаем демо-данные в случае ошибки
          return [
            { day_of_week: 0, day_name: 'Понедельник', start_time: '09:00:00', end_time: '18:00:00' },
            { day_of_week: 1, day_name: 'Вторник', start_time: '09:00:00', end_time: '18:00:00' },
            { day_of_week: 2, day_name: 'Среда', start_time: '09:00:00', end_time: '18:00:00' },
            { day_of_week: 3, day_name: 'Четверг', start_time: '09:00:00', end_time: '18:00:00' },
            { day_of_week: 4, day_name: 'Пятница', start_time: '09:00:00', end_time: '16:00:00' },
          ];
        }
      } catch (err) {
        console.error('Ошибка при получении графика работы врача:', err);
        setError('Не удалось получить график работы');
        addNotification('Не удалось получить график работы', 'error');
        
        // Возвращаем демо-данные в случае ошибки
        return [
          { day_of_week: 0, day_name: 'Понедельник', start_time: '09:00:00', end_time: '18:00:00' },
          { day_of_week: 1, day_name: 'Вторник', start_time: '09:00:00', end_time: '18:00:00' },
          { day_of_week: 2, day_name: 'Среда', start_time: '09:00:00', end_time: '18:00:00' },
          { day_of_week: 3, day_name: 'Четверг', start_time: '09:00:00', end_time: '18:00:00' },
          { day_of_week: 4, day_name: 'Пятница', start_time: '09:00:00', end_time: '16:00:00' },
        ];
      }
    });
  }, [withLoading, addNotification, currentUser]);

  // Автоматическая загрузка записей при монтировании компонента
  useEffect(() => {
    if (currentUser && currentUser.user_id && !hasAppointmentsError) {
      console.log('[AppointmentContext] useEffect: loading appointments and notifications for user:', currentUser);
      if (myAppointments.length === 0) {
        fetchMyAppointments();
      }
      if (notifications.length === 0) {
        fetchNotifications();
      }
      if (appointmentTypes.length === 0) {
        getAppointmentTypes();
      }
    } else if (!currentUser) {
      console.log('[AppointmentContext] useEffect: currentUser не определен, запросы не выполняются');
    } else if (!currentUser.user_id) {
      console.log('[AppointmentContext] useEffect: currentUser.user_id не определен, запросы не выполняются:', currentUser);
    }
  }, [currentUser, fetchMyAppointments, fetchNotifications, hasAppointmentsError, getAppointmentTypes, myAppointments, notifications, appointmentTypes]);
  
  const value = {
    appointments,
    myAppointments,
    loading,
    error,
    notifications,
    unreadNotificationsCount,
    appointmentTypes,
    fetchAppointments,
    fetchMyAppointments,
    createAppointment,
    cancelAppointment,
    confirmAppointment,
    rescheduleAppointment,
    getAvailableSlots,
    getDoctors,
    getPatients,
    getAppointmentTypes,
    getDoctorWorkTimes,
    fetchNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    registrarNotifications,
    registrarUnreadCount,
    fetchRegistrarNotifications,
    markRegistrarNotificationAsRead,
    markAllRegistrarNotificationsAsRead
  };
  
  return (
    <AppointmentContext.Provider value={value}>
      {children}
    </AppointmentContext.Provider>
  );
}; 