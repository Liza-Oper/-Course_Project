import api from '../api';

const PatientAndRegisterAppointmentService = {
    
    /**
     * Получение свободных слотов для записи
     * Для: пациента, регистратора
     * @param {string} doctorId ID врача
     * @param {string} date Дата в формате YYYY-MM-DD
     * @returns {Promise} Промис со списком доступных слотов
     */
    getAvailableSlots: async (doctorId, date) => {
        console.log('Запрос доступных слотов для врача:', doctorId, 'на дату:', date);
        
        // Новый отладочный код
        console.log('Параметры запроса:', { doctor_id: doctorId, date });
        
        try {
        const response = await api.get('/api/appointments/available-slots/', {
            params: { doctor_id: doctorId, date }
        });
        console.log('Ответ сервера о доступных слотах:', response);
        if (response.data && (Array.isArray(response.data) || response.data.results)) {
            return response.data;
        } else {
            console.error('Неожиданный формат данных о слотах:', response.data);
            return { 
            results: [], 
            count: 0,
            note: 'Данные получены в некорректном формате'
            };
        }
        } catch (error) {
        console.error('Ошибка при получении доступных слотов:', error);
        
        // Проверяем ошибку 404 и сообщение о том, что врач не принимает в этот день
        if (error.response && error.response.status === 404) {
            if (error.response.data && error.response.data.detail === "В этот день врач не принимает") {
            console.log('Получено сообщение о нерабочем дне врача');
            return {
                results: [],
                count: 0,
                note: 'В этот день врач не работает. Пожалуйста, выберите рабочий день (Пн-Пт).'
            };
            }
        }
        
        // Создаем тестовые данные, если нет специфической ошибки
        const mockSlots = [];
        const startHour = 9;
        const endHour = 17;
        for (let hour = startHour; hour < endHour; hour++) {
            for (let minute = 0; minute < 60; minute += 30) {
            const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}:00`;
            mockSlots.push({
                id: `demo-slot-${hour}-${minute}`,
                time: timeString,
                available: Math.random() > 0.3,
                is_available: Math.random() > 0.3,
                doctor_id: doctorId
            });
            }
        }
        console.log('Сгенерированы временные слоты для демонстрации:', mockSlots);
        return {
            results: mockSlots,
            count: mockSlots.length,
            note: 'Демонстрационные данные. Сервер временно недоступен.'
        };
        }
    },

    /**
   * Получение доступных дат для записи к врачу
   * Для: пациента, регистратора
   */
  getAvailableDates: async (doctorId, month, year) => {
    try {
      const response = await api.get('/api/appointments/available-slots/', {
        params: {
          doctor_id: doctorId,
          month,
          year
        }
      });
      
      return response.data.available_dates;
    } catch (error) {
      console.error('Ошибка получения доступных дат:', error);
      throw error;
    }
  },
  /**
   @param {Object} appointmentData
   @returns {Promise}
   */
  createAppointment: async (appointmentData) => {
    // Создаем копию данных и добавляем поля patient и doctor
    const apiData = { ...appointmentData };
    
    // Если есть patient_id, добавляем такое же значение в поле patient
    if (apiData.patient_id) {
      apiData.patient = apiData.patient_id;
    }
    
    // Если есть doctor_id, добавляем такое же значение в поле doctor
    if (apiData.doctor_id) {
      apiData.doctor = apiData.doctor_id;
    }
    
    // Если есть schedule, добавляем такое же значение в поле schedule_id
    if (apiData.schedule) {
      apiData.schedule_id = apiData.schedule;
    }
    
    const response = await api.post('/api/appointments/appointments/', apiData);
    return response.data;
  },

};

export default PatientAndRegisterAppointmentService;
