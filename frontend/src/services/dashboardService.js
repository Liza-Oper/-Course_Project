import api from './api';

/**
 * Сервис для работы с дашбордом и статистикой
 */
const dashboardService = {
  /**
   * Получение статистики для дашборда
   * @returns {Promise} Промис с данными статистики
   */
  getDashboardStats: async () => {
    try {
      const response = await api.get('/api/dashboard/summary/');
      return response.data;
    } catch (error) {
      console.error('Ошибка получения статистики дашборда:', error);
      throw error;
    }
  },
  
  /**
   * Получение статистики врача
   * @param {string} doctorId - ID врача (если не указан, используется текущий пользователь)
   * @returns {Promise} Промис с данными статистики врача
   */
  getDoctorStats: async (doctorId = null) => {
    try {
      // Если ID не указан, получаем статистику для текущего пользователя
      const url = doctorId 
        ? `/api/dashboard/doctor-statistics/${doctorId}/`
        : '/api/dashboard/doctor-statistics/current/';
      
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      console.error('Ошибка получения статистики врача:', error);
      throw error;
    }
  },
  
  /**
   * Получение статистики пациента
   * @returns {Promise} Промис с данными статистики пациента
   */
  getPatientStats: async () => {
    try {
      const response = await api.get('/api/dashboard/patient-statistics/');
      return response.data;
    } catch (error) {
      console.error('Ошибка получения статистики пациента:', error);
      throw error;
    }
  },
  
  /**
   * Получение 5 ближайших ожидающих приёмов для врача (без фильтра по дате)
   * @param {number} limit Количество записей
   * @returns {Promise} Промис со списком ближайших приёмов
   */
  getUpcomingAppointments: async (limit = 5) => {
    try {
      const params = {
        status: 'scheduled',
        ordering: 'appointment_time',
        limit
      };
      const response = await api.get('/api/appointments/doctor-appointments/', { params });
      return response.data;
    } catch (error) {
      console.error('Ошибка получения ближайших приемов:', error);
      throw error;
    }
  },
  
  /**
   * Получение ближайших ожидающих приёмов для врача только на текущий день
   * @param {number} limit Количество записей
   * @returns {Promise} Промис со списком ближайших приёмов на сегодня
   */
  getTodayAppointments: async (limit = 5) => {
    try {
      const params = {
        status: 'scheduled',
        time_filter: 'today',
        ordering: 'appointment_time',
        limit
      };
      const response = await api.get('/api/appointments/doctor-appointments/', { params });
      return response.data;
    } catch (error) {
      console.error('Ошибка получения сегодняшних приемов:', error);
      throw error;
    }
  },
  
  /**
   * Получение последних результатов лабораторных исследований
   * @param {number} limit Количество записей
   * @returns {Promise} Промис со списком последних результатов
   */
  getLatestLabResults: async (limit = 5) => {
    try {
      const response = await api.get('/api/lab-results/latest/', {
        params: { limit }
      });
      return response.data;
    } catch (error) {
      console.error('Ошибка получения последних результатов анализов:', error);
      throw error;
    }
  },

  /**
   * Обновление материализованного представления статистики
   * @returns {Promise} Промис с результатом операции
   */
  refreshStatistics: async () => {
    try {
      const response = await api.post('/api/dashboard/refresh-statistics/');
      return response.data;
    } catch (error) {
      console.error('Ошибка обновления статистики:', error);
      throw error;
    }
  },
  
  /**
   * Получение топа врачей по количеству приемов
   * @param {number} limit Количество записей
   * @returns {Promise} Промис со списком врачей
   */
  getTopDoctors: async (limit = 5) => {
    try {
      const response = await api.get('/api/dashboard/top-doctors/', {
        params: { limit }
      });
      return response.data;
    } catch (error) {
      console.error('Ошибка получения списка топ-врачей:', error);
      throw error;
    }
  },
  
  /**
   * Получение статистики по типам записей на прием
   * @returns {Promise} Промис с данными статистики по типам записей
   */
  getAppointmentTypeStats: async () => {
    try {
      const response = await api.get('/api/dashboard/appointment-type-stats/');
      return response.data;
    } catch (error) {
      console.error('Ошибка получения статистики по типам записей:', error);
      throw error;
    }
  },
  
  /**
   * Получение статистики по времени записей на прием
   * @param {string} period Период (day, week, month, year)
   * @returns {Promise} Промис с данными статистики по времени
   */
  getAppointmentTimeStats: async (period = 'month') => {
    try {
      const response = await api.get('/api/dashboard/appointment-time-stats/', {
        params: { period }
      });
      return response.data;
    } catch (error) {
      console.error('Ошибка получения статистики по времени:', error);
      throw error;
    }
  },
  
  /**
   * Получение количества записей на прием по дням недели
   * @returns {Promise} Промис с данными статистики по дням недели
   */
  getAppointmentsByWeekday: async () => {
    try {
      const response = await api.get('/api/dashboard/appointments-by-weekday/');
      return response.data;
    } catch (error) {
      console.error('Ошибка получения статистики по дням недели:', error);
      throw error;
    }
  },
  
  /**
   * Получение журнала действий пользователей (для администраторов)
   * @param {Object} params Параметры запроса (фильтрация, пагинация)
   * @returns {Promise} Промис с журналом действий
   */
  getActionLogs: async (params = {}) => {
    try {
      const response = await api.get('/api/dashboard/action-logs/', { params });
      return response.data;
    } catch (error) {
      console.error('Ошибка получения журнала действий:', error);
      throw error;
    }
  }
};

export default dashboardService; 