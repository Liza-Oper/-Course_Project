import api from '../api';

/**
 * Сервис для работы с записями на прием
 */
const AllAppointmentService = {

/**
   * Получение всех записей текущего пользователя
   * Для: пациента, врача, регистратора (универсальный)
   * @param {Object} params Параметры запроса (фильтрация, пагинация)
   * @returns {Promise} Промис со списком записей
   */
getUserAppointments: async (params = {}) => {
    const response = await api.get('/api/appointments/my-appointments/', { params });
    return response.data;
  },

  /**
   * Получение детальной информации о записи
   * Для: пациента, врача, регистратора
   * @param {string} appointmentId ID записи
   * @returns {Promise} Промис с данными записи
   */
  getAppointmentById: async (appointmentId) => {
    const response = await api.get(`/api/appointments/appointments/${appointmentId}/`);
    return response.data;
  },

  /**
   * Отмена записи на прием
   * Для: пациента, врача, регистратора
   * @param {string} appointmentId ID записи
   * @param {Object} cancelData Данные для отмены (причина и т.д.)
   * @returns {Promise} Промис с результатом операции
   */
  cancelAppointment: async (appointmentId, cancelData = {}) => {
    console.log('appointmentService.cancelAppointment вызван', appointmentId, cancelData);
    
    // Дополнительное логирование для отладки
    console.log('Тип cancelData:', typeof cancelData);
    console.log('Содержимое cancelData:', JSON.stringify(cancelData));
    console.log('Отправка запроса на URL:', `/api/appointments/appointments/${appointmentId}/cancel/`);
    
    try {
      const response = await api.post(`/api/appointments/appointments/${appointmentId}/cancel/`, cancelData);
      console.log('Успешный ответ от сервера:', response.data);
      return response.data;
    } catch (error) {
      console.error('Ошибка при отмене записи:', error);
      if (error.response) {
        console.error('Ответ сервера с ошибкой:', error.response.data);
      }
      throw error;
    }
  },

  /**
   * Получение списка отделений
   * Для: пациента, врача, регистратора
   * @returns {Promise} Промис со списком отделений
   */
  getDepartments: async () => {
    console.log('Запрос списка отделений');
    try {
      const response = await api.get('/api/accounts/departments/');
      console.log('Получены отделения:', response.data);
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке отделений:', error);
      return [];
    }
  },

  /**
   * Получение списка специализаций
   * Для: пациента, врача, регистратора
   * @returns {Promise} Промис со списком специализаций
   */
  getSpecializations: async () => {
    console.log('Запрос списка специализаций');
    try {
      const response = await api.get('/api/accounts/specializations/');
      console.log('Получены специализации:', response.data);
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке специализаций:', error);
      return [];
    }
  },
  
  /**
   * Получение списка специализаций по отделению
   * Для: пациента, врача, регистратора
   * @param {number} departmentId ID отделения
   * @returns {Promise} Промис со списком специализаций
   */
  getSpecializationsByDepartment: async (departmentId) => {
    console.log(`Запрос списка специализаций по отделению ${departmentId}`);
    try {
      const response = await api.get(`/api/accounts/departments/${departmentId}/specializations/`);
      console.log('Получены специализации по отделению:', response.data);
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке специализаций по отделению:', error);
      return [];
    }
  },
  
  /**
   * Получение списка врачей
   * Для: пациента, врача, регистратора
   * @param {boolean} detailed Получить подробную информацию о врачах
   * @returns {Promise} Промис со списком врачей
   */
  getDoctors: async (detailed = false) => {
    console.log('Запрос списка врачей');
    try {
      const params = detailed ? { detailed: true } : {};
      const response = await api.get('/api/accounts/doctors/', { params });
      console.log('Получены врачи:', response.data);
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке врачей:', error);
      return [];
    }
  },
  
  /**
   * Получение информации о враче по ID
   * Для: пациента, врача, регистратора
   * @param {string} doctorId ID врача
   * @returns {Promise} Промис с данными врача
   */
  getDoctorById: async (doctorId) => {
    console.log(`Запрос информации о враче ${doctorId}`);
    try {
      const response = await api.get(`/api/accounts/doctors/${doctorId}/`);
      console.log('Получена информация о враче:', response.data);
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке информации о враче:', error);
      throw error;
    }
  },

  /**
   * Получение списка врачей по отделению
   * Для: пациента, врача, регистратора
   * @param {number} departmentId ID отделения
   * @param {Object} options Опции запроса (detailed: true/false)
   * @returns {Promise} Промис со списком врачей
   */
  getDoctorsByDepartment: async (departmentId, options = {}) => {
    console.log(`Запрос списка врачей по отделению ${departmentId}, detailed: ${options.detailed}`);
    try {
      const response = await api.get(`/api/accounts/departments/${departmentId}/doctors/`, { 
        params: {
          detailed: options.detailed ? 'true' : undefined
        } 
      });
      console.log('Получены врачи по отделению:', response.data);
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке врачей по отделению:', error);
      return [];
    }
  },
  
  /**
   * Получение списка врачей по специализации
   * Для: пациента, врача, регистратора
   * @param {number} specializationId ID специализации
   * @param {Object} options Опции запроса (detailed: true/false)
   * @returns {Promise} Промис со списком врачей
   */
  getDoctorsBySpecialization: async (specializationId, options = {}) => {
    console.log(`Запрос списка врачей по специализации ${specializationId}, detailed: ${options.detailed}`);
    try {
      const response = await api.get(`/api/accounts/specializations/${specializationId}/doctors/`, { 
        params: {
          detailed: options.detailed ? 'true' : undefined
        } 
      });
      console.log('Получены врачи по специализации:', response.data);
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке врачей по специализации:', error);
      return [];
    }
  },

  /**
   * Перенос записи на другое время
   * Для: пациента, врача, регистратора
   * @param {string} appointmentId ID записи
   * @param {Object} rescheduleData Данные для переноса (новая дата и время)
   * @returns {Promise} Промис с обновленными данными записи
   */
  rescheduleAppointment: async (appointmentId, rescheduleData) => {
    const response = await api.post(`/api/appointments/appointments/${appointmentId}/reschedule/`, rescheduleData);
    return response.data;
  },

  /**
   * Получение уведомлений пользователя
   * Для: пациента, врача, регистратора
   * @param {Object} params Параметры запроса (фильтрация, пагинация)
   * @returns {Promise} Промис со списком уведомлений
   */
  getUserNotifications: async (params = {}) => {
    console.log('Запрос уведомлений пользователя с параметрами:', params);
    try {
      const response = await api.get('/api/appointments/notifications/', { params });
      console.log('Полученные уведомления:', response.data);
      
      // Проверяем формат данных и обрабатываем их корректно
      let notifications = [];
      if (Array.isArray(response.data)) {
        notifications = response.data;
      } else if (response.data && Array.isArray(response.data.results)) {
        notifications = response.data.results;
      } else if (response.data && typeof response.data === 'object') {
        // В случае, если это объект, извлекаем из него массив или преобразуем в массив
        const possibleArrayKeys = ['notifications', 'results', 'data', 'items'];
        for (const key of possibleArrayKeys) {
          if (Array.isArray(response.data[key])) {
            notifications = response.data[key];
            break;
          }
        }
        
        // Если ничего не найдено, но это объект - добавляем его как одно уведомление
        if (notifications.length === 0 && !Array.isArray(response.data)) {
          notifications = [response.data];
        }
      }
      
      console.log('Обработанные уведомления:', notifications);
      return notifications;
    } catch (error) {
      console.error('Ошибка при получении уведомлений пользователя:', error);
      if (error.response) {
        console.error('Детали ошибки:', error.response.data);
      }
      return [];
    }
  },

  /**
   * Отметка уведомления как прочитанного
   * Для: пациента, врача, регистратора
   * @param {string} notificationId ID уведомления
   * @returns {Promise} Промис с результатом операции
   */
  markNotificationAsRead: async (notificationId) => {
    const response = await api.post(`/api/appointments/notifications/${notificationId}/mark-read/`);
    return response.data;
  },

  /**
   * Отметка всех уведомлений как прочитанных
   * Для: пациента, врача, регистратора
   * @returns {Promise} Промис с результатом операции
   */
  markAllNotificationsAsRead: async () => {
    const response = await api.post('/api/appointments/notifications/mark-all-read/');
    return response.data;
  },

  /**
   * Проверка возможности отмены или переноса записи
   * Для: пациента, врача, регистратора
   * @param {string} appointmentId ID записи
   * @returns {Promise} Промис с результатом проверки
   */
  checkAppointmentModificationAvailability: async (appointmentId) => {
    const response = await api.get(`/api/appointments/appointments/${appointmentId}/check-modification/`);
    return response.data;
  },

  /**
   * Получение уведомлений о приёмах
   * Для: пациента, врача, регистратора
   * @returns {Promise} Промис со списком уведомлений
   */
  getAppointmentNotifications: async () => {
    const response = await api.get('/api/appointments/notifications/');
    return response.data;
  },

  /**
   * Отметить уведомление о приёме как прочитанное
   * Для: пациента, врача, регистратора
   * @param {number} notificationId
   * @returns {Promise}
   */
  markAppointmentNotificationAsRead: async (notificationId) => {
    const response = await api.post(`/api/appointments/notifications/${notificationId}/mark-read/`);
    return response.data;
  },

  /**
   * Отметить все уведомления о приёмах как прочитанные
   * Для: пациента, врача, регистратора
   * @returns {Promise}
   */
  markAllAppointmentNotificationsAsRead: async () => {
    const response = await api.post('/api/appointments/notifications/mark-all-read/');
    return response.data;
  },

  /**
   * Получение всех типов приёмов
   * Для: пациента, врача, регистратора
   * @returns {Promise<Array>} Промис со списком типов приёмов
   */
  getAppointmentTypes: async () => {
    try {
      const response = await api.get('/api/appointments/appointment-types/');
      console.log('Получены типы приемов:', response.data);
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке типов приемов:', error);
      return [];
    }
  },
};
    
export default AllAppointmentService;