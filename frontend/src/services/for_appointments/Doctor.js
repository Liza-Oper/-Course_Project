import api from '../api';

const DoctorAppointmentService = {

/**
   * Получение всех записей текущего врача
   * Для: врача
   * @param {Object} params Параметры запроса (фильтрация по датам: date, date__gte, date__lte, status и т.д.)
   * @returns {Promise} Промис со списком записей
   */
getDoctorAppointments: async (params = {}) => {
    try {
      console.log('Запрос приёмов врача с параметрами:', params);
      const response = await api.get('/api/appointments/doctor-appointments/', { params });
      return response.data;
    } catch (error) {
      console.error('Ошибка получения записей врача:', error);
      throw error;
    }
  },

  /**
   * Получение профиля текущего врача
   * Для: врача
   * @returns {Promise} Промис с данными профиля врача
   */
  getDoctorProfile: async () => {
    try {
      // Т.к. API еще не существует, возвращаем демо-данные
      console.log('Используем демо-данные для профиля врача вместо запроса к API');
      
      // В реальном приложении эта функция должна вызывать API
      // return await api.get('/api/accounts/doctor-profile/');
      
      // Демо-данные
      return {
        doctor_id: "demo-doctor-id",
        user_id: "demo-user-id", 
        first_name: "Иван",
        last_name: "Петров",
        specialty: "Терапевт",
        department: "Терапевтическое отделение",
        work_times: [
          { day_of_week: 0, day_name: 'Понедельник', start_time: '09:00:00', end_time: '18:00:00' },
          { day_of_week: 1, day_name: 'Вторник', start_time: '09:00:00', end_time: '18:00:00' },
          { day_of_week: 2, day_name: 'Среда', start_time: '09:00:00', end_time: '18:00:00' },
          { day_of_week: 3, day_name: 'Четверг', start_time: '09:00:00', end_time: '18:00:00' },
          { day_of_week: 4, day_name: 'Пятница', start_time: '09:00:00', end_time: '16:00:00' },
        ]
      };
    } catch (error) {
      console.error('Ошибка получения профиля врача:', error);
      throw error;
    }
  },

  /**
   * Завершение приема пациента врачом (установка статуса ATTENDED)
   * Для: врача
   * @param {string} appointmentId ID записи на прием
   * @returns {Promise} Промис с обновленными данными записи
   */
  completeAppointment: async (appointmentId) => {
    try {
      const response = await api.post(`/api/appointments/appointments/${appointmentId}/complete/`);
      return response.data;
    } catch (error) {
      console.error('Ошибка при завершении приема:', error);
      throw error;
    }
  },
  
  /**
   * Создание направления на анализы
   * Для: врача
   * @param {string} entryId ID записи в медкарте
   * @param {Object} referralData Данные для направления (test_type, comment)
   * @returns {Promise} Промис с данными созданного направления
   */
  createTestReferral: async (entryId, referralData) => {
    try {
      const response = await api.post(`/api/appointments/medical-record-entries/${entryId}/test-referrals/`, referralData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при создании направления на анализы:', error);
      throw error;
    }
  },

  /**
   * Создание медицинской записи
   * Для: врача
   * @param {string} recordId ID медицинской карты
   * @param {Object} entryData Данные записи
   * @returns {Promise} Промис с данными созданной записи
   */
  createMedicalRecordEntry: async (recordId, entryData) => {
    try {
      const response = await api.post(`/api/appointments/medical-records/${recordId}/entries/`, entryData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при создании записи в медкарте:', error);
      throw error;
    }
  },
  
  /**
   * Обновление записи в медкарте
   * Для: врача
   * @param {string} entryId ID записи
   * @param {Object} entryData Данные для обновления
   * @returns {Promise} Промис с обновленными данными
   */
  updateMedicalRecordEntry: async (entryId, entryData) => {
    try {
      const response = await api.patch(`/api/appointments/medical-record-entries/${entryId}/`, entryData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при обновлении записи в медкарте:', error);
      throw error;
    }
  },
  
  /**
   * Создание диагноза
   * Для: врача
   * @param {string} entryId ID записи в медкарте
   * @param {Object} diagnosisData Данные диагноза
   * @returns {Promise} Промис с данными созданного диагноза
   */
  createDiagnosis: async (entryId, diagnosisData) => {
    try {
      const response = await api.post(`/api/appointments/medical-record-entries/${entryId}/diagnoses/`, diagnosisData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при создании диагноза:', error);
      throw error;
    }
  },
  
  /**
   * Создание назначения
   * Для: врача
   * @param {string} entryId ID записи в медкарте
   * @param {Object} prescriptionData Данные назначения
   * @returns {Promise} Промис с данными созданного назначения
   */
  createPrescription: async (entryId, prescriptionData) => {
    try {
      const response = await api.post(`/api/appointments/medical-record-entries/${entryId}/prescriptions/`, prescriptionData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при создании назначения:', error);
      throw error;
    }
  },
  
  /**
   * Создание рекомендации
   * Для: врача
   * @param {string} entryId ID записи в медкарте
   * @param {Object} recommendationData Данные рекомендации
   * @returns {Promise} Промис с данными созданной рекомендации
   */
  createRecommendation: async (entryId, recommendationData) => {
    try {
      const response = await api.post(`/api/appointments/medical-record-entries/${entryId}/recommendations/`, recommendationData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при создании рекомендации:', error);
      throw error;
    }
  },

  /**
   * Получение списка пациентов врача (на основе истории визитов)
   * Для: врача
   * @param {Object} params Параметры запроса
   * @returns {Promise} Промис со списком пациентов
   */
  getDoctorPatients: async (params = {}) => {
    try {
      // Этот эндпоинт может возвращать список пациентов, которые были на приеме у врача
      const response = await api.get('/api/accounts/doctor-patients/', { params });
      return response.data;
    } catch (error) {
      console.error('Ошибка при получении списка пациентов врача:', error);
      throw error;
    }
  },
};

export default DoctorAppointmentService;