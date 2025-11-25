import api from '../api';

const PatientAppointmentService = {
/**
   * Получение всех приёмов текущего пациента
   * Для: пациента
   * @param {Object} params Параметры запроса (фильтрация, пагинация)
   * @returns {Promise} Промис со списком приёмов
   */
getPatientAppointments: async (params = {}) => {
    try {
      console.log('Запрос приёмов пациента с параметрами:', params);
      const response = await api.get('/api/appointments/my-appointments/', { params });
      return response.data;
    } catch (error) {
      console.error('Ошибка получения приёмов пациента:', error);
      throw error;
    }
  },
};

export default PatientAppointmentService;