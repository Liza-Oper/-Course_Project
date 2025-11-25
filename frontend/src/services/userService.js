import api from './api';

/**
 * Сервис для работы с пользователями
 */
const userService = {
  /**
   * Получение списка пациентов
   * @param {Object} params Параметры запроса (фильтрация, поиск)
   * @returns {Promise} Промис со списком пациентов
   */
  getPatients: async (params = {}) => {
    try {
      const response = await api.get('/api/accounts/patients/', { params });
      return response.data.results || response.data || [];
    } catch (error) {
      console.error('Ошибка получения списка пациентов:', error);
      return [];
    }
  },

  /**
   * Получение списка врачей
   * @param {Object} params Параметры запроса (фильтрация, поиск)
   * @returns {Promise} Промис со списком врачей
   */
  getDoctors: async (params = {}) => {
    try {
      const response = await api.get('/api/accounts/doctors/', { params });
      return response.data.results || response.data || [];
    } catch (error) {
      console.error('Ошибка получения списка врачей:', error);
      return [];
    }
  },

  /**
   * Получение информации о пациенте
   * @param {string} patientId ID пациента
   * @returns {Promise} Промис с данными пациента
   */
  getPatientById: async (patientId) => {
    try {
      const response = await api.get(`/api/accounts/patients/${patientId}/`);
      return response.data;
    } catch (error) {
      console.error(`Ошибка получения информации о пациенте ${patientId}:`, error);
      throw error;
    }
  },

  /**
   * Получение информации о враче
   * @param {string} doctorId ID врача
   * @returns {Promise} Промис с данными врача
   */
  getDoctorById: async (doctorId) => {
    try {
      const response = await api.get(`/api/accounts/doctors/${doctorId}/`);
      return response.data;
    } catch (error) {
      console.error(`Ошибка получения информации о враче ${doctorId}:`, error);
      throw error;
    }
  }
};

export default userService; 