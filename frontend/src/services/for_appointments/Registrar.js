import api from '../api';

/**
 * Сервис для работы с отделениями и регистрацией (Registrar)
 */
const RegistrarService = {
  /**
   * Получение информации об отделении по ID
   * @param {number|string} departmentId
   * @returns {Promise} Промис с данными отделения
   */
  getDepartmentById: async (departmentId) => {
    try {
      const response = await api.get(`/api/accounts/departments/${departmentId}/`);
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке отделения:', error);
      throw error;
    }
  },
  /**
   * Получение списка врачей
   * @param {boolean} detailed Получить подробную информацию о врачах
   * @returns {Promise} Промис со списком врачей
   */
  getDoctors: async (detailed = false) => {
    try {
      const params = detailed ? { detailed: true } : {};
      const response = await api.get('/api/accounts/doctors/', { params });
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке врачей:', error);
      return [];
    }
  },
  /**
   * Получение всех типов приёмов
   * @returns {Promise<Array>} Промис со списком типов приёмов
   */
  getAppointmentTypes: async () => {
    try {
      const response = await api.get('/api/appointments/appointment-types/');
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке типов приёмов:', error);
      return [];
    }
  },
};

export default RegistrarService;
