import api from '../api';

const PatientAndDoctorAppointmentService = {
    /**
   * Получение истории записей пациента
   * Для: пациента, врача
   * @param {Object} params Параметры запроса (фильтрация, пагинация)
   * @returns {Promise} Промис с историей записей
   */
  getAppointmentHistory: async (params = {}) => {
    const response = await api.get('/api/appointments/appointment-history/', { params });
    return response.data;
  },

  /**
   * Получение полной медицинской истории пациента с информацией о врачах
   * Для: врача, пациента
   * @param {string} patientId ID пациента
   * @returns {Promise} Промис с данными истории болезни
   */
  getPatientMedicalHistory: async (patientId) => {
    try {
      const response = await api.get(`/api/accounts/patients/${patientId}/medical-history/`);
      return response.data;
    } catch (error) {
      console.error('Ошибка при получении истории болезни пациента:', error);
      throw error;
    }
  },

    
};

export default PatientAndDoctorAppointmentService;

