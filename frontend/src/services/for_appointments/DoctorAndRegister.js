import api from '../api';

/**
 * Сервис для работы с записями на прием
 */
const DocAndRegAppointmentService = {

    /**
     * Подтверждение записи (для врачей и регистраторов)
     * Для: врача, регистратора
     * @param {string} appointmentId ID записи
     * @returns {Promise} Промис с результатом операции
     */
    confirmAppointment: async (appointmentId) => {
        console.log('[appointmentService] confirmAppointment вызван, appointmentId:', appointmentId);
        const response = await api.post(`/api/appointments/appointments/${appointmentId}/confirm/`);
        return response.data;
    },
    
    /**
   * Получение списка всех записей (для врачей и регистраторов)
   * Для: врача, регистратора
   * @param {Object} params Параметры запроса (фильтрация, пагинация)
   * @returns {Promise} Промис со списком записей
   */
  getAllAppointments: async (params = {}) => {
    try {
      // Если запрошена детальная информация, добавляем параметр
      if (params.detailed) {
        params.detailed = true;
      }
      
      // Используем доступный endpoint из Django
      const response = await api.get('/api/appointments/appointments/', { params });
      
      // Проверяем и обрабатываем ответ от сервера
      console.log('getAllAppointments полученные данные:', response.data);
      
      // Если данные в формате пагинации (с results)
      if (response.data && response.data.results !== undefined) {
        if (Array.isArray(response.data.results)) {
          return response.data; // Возвращаем в исходном формате с пагинацией
        } else {
          console.warn('Получены некорректные данные: results не является массивом', response.data);
          return { 
            count: 0, 
            next: null, 
            previous: null, 
            results: [] 
          };
        }
      } 
      // Если данные уже в виде массива
      else if (Array.isArray(response.data)) {
        return {
          count: response.data.length,
          next: null,
          previous: null,
          results: response.data
        };
      } 
      // Если формат данных неизвестен
      else {
        console.warn('Получены данные в неожиданном формате', response.data);
        return { 
          count: 0, 
          next: null, 
          previous: null, 
          results: [] 
        };
      }
    } catch (error) {
      console.error('Ошибка при получении списка записей:', error);
      return { 
        count: 0, 
        next: null, 
        previous: null, 
        results: [] 
      };
    }
  },

  /**
   * Обновление существующей записи
   * Для: врача, регистратора
   * @param {string} appointmentId ID записи
   * @param {Object} appointmentData Данные для обновления записи
   * @returns {Promise} Промис с обновленными данными записи
   */
  updateAppointment: async (appointmentId, appointmentData) => {
    const response = await api.patch(`/api/appointments/appointments/${appointmentId}/`, appointmentData);
    return response.data;
  },

  /**
   @param {string} doctorId
   @param {Object} params
   @returns {Promise}
   */
  getDoctorWorkTime: async (doctorId, params = {}) => {
    console.log(`Запрос расписания врача ${doctorId}`, params);
    try {
      const response = await api.get(`/api/appointments/doctors/${doctorId}/work-times/`, 
        { params });
      console.log('Получено расписание врача:', response.data);
      if (response.data.results) {
        return response.data.results;
      }
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке расписания врача:', error);
      return [];
    }
  },

  /**
   * Получение списка пациентов
   * Для: врача, регистратора
   * @param {Object} params Параметры запроса (фильтрация, пагинация)
   * @returns {Promise} Промис со списком пациентов
   */
  getPatients: async (params = {}) => {
    console.log('Запрос списка пациентов с параметрами:', params);
    try {
      // Используем endpoint из API для получения пациентов
      const response = await api.get('/api/accounts/patients/', { params });
      console.log('Ответ с пациентами:', response);
      return response.data;
    } catch (error) {
      console.error('Ошибка получения списка пациентов:', error);
      // Возвращаем пустой список в случае ошибки
      return [];
    }
  },
  
  /**
   * Получение расписания врача
   * Для: врача, регистратора
   * @param {string} doctorId ID врача
   * @param {string} startDate Начальная дата в формате YYYY-MM-DD
   * @param {string} endDate Конечная дата в формате YYYY-MM-DD
   * @returns {Promise} Промис с расписанием врача
   */
  getDoctorSchedule: async (doctorId, startDate, endDate) => {
    const response = await api.get(`/api/appointments/doctors/${doctorId}/work-times/`, {
      params: { start_date: startDate, end_date: endDate }
    });
    return response.data;
  },
  
  // Преобразование времени HH:MM → HH:MM:SS
  hhmmToHhmmss: (t = '') =>
    t.length === 5 ? t + ':00' : t || '00:00:00',
  
  buildPayload: (row, doctorId) => ({
    doctor_id: doctorId,
    day_of_week: row.day_of_week,
    start_time: row.is_working ? DocAndRegAppointmentService.hhmmToHhmmss(row.start_time) : '00:00:00',
    end_time:   row.is_working ? DocAndRegAppointmentService.hhmmToHhmmss(row.end_time)   : '00:00:00',
  }),

  /**
   * Создание или обновление расписания врача (для врачей и регистраторов)
   * Для: врача, регистратора
   * @param {string} doctorId ID врача
   * @param {Object} scheduleData Данные расписания
   * @returns {Promise} Промис с данными расписания
   */
  updateDoctorSchedule: async (doctorId, scheduleData) => {
    try {
      console.log('Обновление расписания для доктора', doctorId, 'данные:', scheduleData);
      // Получаем текущее расписание (чтобы знать ID существующих записей)
      const currentSchedule = await api.get(`/api/appointments/doctors/${doctorId}/work-times/`);
      const currentWorkTimes = Array.isArray(currentSchedule.data) ? currentSchedule.data : 
        (currentSchedule.data && currentSchedule.data.results ? currentSchedule.data.results : []);
      
      // Сопоставляем новые данные с существующими записями
      const updatePromises = [];
      
      // 1. Обрабатываем рабочие дни
      if (scheduleData.work_times && Array.isArray(scheduleData.work_times)) {
        for (const row of scheduleData.work_times) {
          if (!row.is_working) {
            // День нерабочий — пропускаем
            continue;
          }
          const payload = DocAndRegAppointmentService.buildPayload(row, doctorId);
          if (row.work_time_id) {
            // Обновить существующую
            updatePromises.push(api.put(`/api/appointments/work-times/${row.work_time_id}/`, payload));
          } else {
            // Новый рабочий день
            updatePromises.push(api.post('/api/appointments/work-times/', payload));
          }
        }
      }
      
      // 2. Обработка перерывов (breaks)
      // Получаем существующие перерывы для сравнения
      const currentBreaksResponse = await api.get(`/api/appointments/breaks/`, { 
        params: { doctor_id: doctorId } 
      });
      const currentBreaks = Array.isArray(currentBreaksResponse.data) ? 
        currentBreaksResponse.data : 
        (currentBreaksResponse.data && currentBreaksResponse.data.results ? 
          currentBreaksResponse.data.results : []);
      
      if (scheduleData.breaks && Array.isArray(scheduleData.breaks)) {
        for (const breakItem of scheduleData.breaks) {
          // Если у перерыва есть ID, проверяем, существует ли он
          if (breakItem.break_id) {
            const existingBreak = currentBreaks.find(b => b.break_id === breakItem.break_id);
            if (existingBreak) {
              // Обновляем существующий перерыв
              updatePromises.push(
                api.put(`/api/appointments/breaks/${breakItem.break_id}/`, {
                  doctor_id: doctorId,
                  day_of_week: breakItem.day_of_week,
                  start_time: breakItem.start_time,
                  end_time: breakItem.end_time,
                  description: breakItem.description
                })
              );
            }
          } else {
            // Создаем новый перерыв, если нет ID
            updatePromises.push(
              api.post(`/api/appointments/breaks/`, {
                doctor_id: doctorId,
                day_of_week: breakItem.day_of_week,
                start_time: breakItem.start_time,
                end_time: breakItem.end_time,
                description: breakItem.description
              })
            );
          }
        }
      }
      
      // 3. Обработка выходных/отпусков (blackouts)
      if (scheduleData.blackouts && Array.isArray(scheduleData.blackouts)) {
        // Получаем существующие blackouts для сравнения
        const currentBlackoutsResponse = await api.get(`/api/appointments/blackouts/`, { 
          params: { doctor_id: doctorId } 
        });
        const currentBlackouts = Array.isArray(currentBlackoutsResponse.data) ? 
          currentBlackoutsResponse.data : 
          (currentBlackoutsResponse.data && currentBlackoutsResponse.data.results ? 
            currentBlackoutsResponse.data.results : []);
        
        for (const blackout of scheduleData.blackouts) {
          // Если у blackout есть ID, проверяем, существует ли он
          if (blackout.blackout_id) {
            const existingBlackout = currentBlackouts.find(b => b.blackout_id === blackout.blackout_id);
            if (existingBlackout) {
              // Обновляем существующий blackout
              updatePromises.push(
                api.put(`/api/appointments/blackouts/${blackout.blackout_id}/`, {
                  doctor_id: doctorId,
                  date: blackout.date,
                  blackout_type: blackout.blackout_type,
                  description: blackout.description
                })
              );
            }
          } else {
            // Создаем новый blackout, если нет ID
            updatePromises.push(
              api.post(`/api/appointments/blackouts/`, {
                doctor_id: doctorId,
                date: blackout.date,
                blackout_type: blackout.blackout_type,
                description: blackout.description
              })
            );
          }
        }
      }
      
      // 4. Обработка срочных приёмов (urgentAppointments)
      if (scheduleData.urgentAppointments && Array.isArray(scheduleData.urgentAppointments)) {
        // Получаем существующие срочные приёмы для сравнения
        const currentUrgentResponse = await api.get(`/api/appointments/urgent-appointments/`, { 
          params: { doctor_id: doctorId } 
        });
        const currentUrgent = Array.isArray(currentUrgentResponse.data) ? 
          currentUrgentResponse.data : 
          (currentUrgentResponse.data && currentUrgentResponse.data.results ? 
            currentUrgentResponse.data.results : []);
        
        for (const urgent of scheduleData.urgentAppointments) {
          // Если у urgent есть ID, проверяем, существует ли он
          if (urgent.urgent_id) {
            const existingUrgent = currentUrgent.find(u => u.urgent_id === urgent.urgent_id);
            if (existingUrgent) {
              // Обновляем существующий срочный приём
              updatePromises.push(
                api.put(`/api/appointments/urgent-appointments/${urgent.urgent_id}/`, {
                  doctor_id: doctorId,
                  date: urgent.date,
                  time: urgent.time,
                  description: urgent.description
                })
              );
            }
          } else {
            // Создаем новый срочный приём, если нет ID
            updatePromises.push(
              api.post(`/api/appointments/urgent-appointments/`, {
                doctor_id: doctorId,
                date: urgent.date,
                time: urgent.time,
                description: urgent.description
              })
            );
          }
        }
      }
      
      // Ждем завершения всех запросов
      await Promise.all(updatePromises);
      console.log('Все запросы по обновлению расписания выполнены успешно');
      
      // Возвращаем обновленные данные
      const updatedSchedule = await api.get(`/api/appointments/doctors/${doctorId}/work-times/`);
      return updatedSchedule.data;
    } catch (error) {
      console.error('Ошибка при обновлении расписания врача:', error);
      throw error;
    }
  },

  /**
   * Получение рабочих часов врача по ID
   * Для: врача, регистратора
   * @param {string} doctorId ID врача
   * @returns {Promise} Промис с данными рабочих часов
   */
  getDoctorWorkTimes: async (doctorId) => {
    try {
      console.log(`Запрос рабочих часов врача ${doctorId}`);
      const response = await api.get(`/api/appointments/doctors/${doctorId}/work-times/`);
      console.log('Получены рабочие часы врача:', response.data);
      
      // Обработка различных форматов ответа
      if (response.data.results) {
        return response.data.results;
      }
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке рабочих часов врача:', error);
      return [];
    }
  },

  /**
   * Получение медицинской карты пациента
   * Для: врача, регистратора
   * @param {string} patientId ID пациента
   * @returns {Promise} Промис с данными медкарты
   */
  getPatientMedicalRecord: async (patientId) => {
    try {
      const response = await api.get(`/api/appointments/medical-records/${patientId}/`);
      return response.data;
    } catch (error) {
      console.error('Ошибка при получении медкарты:', error);
      throw error;
    }
  },

  /**
   * Создание медицинской карты пациента
   * Для: врача, регистратор
   * @param {Object} data { patient: patientId }
   * @returns {Promise} Промис с данными созданной медкарты
   */
  createMedicalRecord: async (data) => {
    try {
      const response = await api.post('/api/appointments/medical-records/', data);
      return response.data;
    } catch (error) {
      console.error('Ошибка при создании медкарты:', error);
      throw error;
    }
  },
  
  /**
   * Получение информации о пациенте
   * Для: врача, регистратора
   * @param {string} patientId ID пациента
   * @returns {Promise} Промис с данными пациента
   */
  getPatientById: async (patientId) => {
    try {
      const response = await api.get(`/api/accounts/patients/${patientId}/`);
      return response.data;
    } catch (error) {
      console.error('Ошибка при получении данных пациента:', error);
      throw error;
    }
  },

  /**
   * Получение записей на прием конкретного пациента
   * Для: врача, регистратора
   * @param {string} patientId ID пациента
   * @param {Object} params Дополнительные параметры запроса
   * @returns {Promise} Промис со списком записей пациента
   */
  getPatientAppointments: async (patientId, params = {}) => {
    try {
      const apiParams = { ...params, patient_id: patientId };
      const response = await api.get('/api/appointments/appointments/', { params: apiParams });
      return response.data.results || response.data || [];
    } catch (error) {
      console.error(`Ошибка при получении записей пациента ${patientId}:`, error);
      return [];
    }
  },

  /**
   * Получение перерывов врача
   * Для: врача, регистратора
   * @param {string} doctorId ID врача
   * @returns {Promise} Промис с данными перерывов
   */
  getBreaks: async (doctorId) => {
    try {
      console.log(`Запрос перерывов врача ${doctorId}`);
      const response = await api.get('/api/appointments/breaks/', {
        params: { doctor_id: doctorId }
      });
      console.log('Получены перерывы врача:', response.data);
      
      // Обработка различных форматов ответа
      if (response.data.results) {
        return response.data.results;
      }
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке перерывов врача:', error);
      return [];
    }
  },

  /**
   * Создание перерыва
   * Для: врача, регистратора
   * @param {Object} breakData Данные перерыва
   * @returns {Promise} Промис с созданным перерывом
   */
  createBreak: async (breakData) => {
    try {
      const response = await api.post(`/api/appointments/breaks/`, breakData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при создании перерыва:', error);
      throw error;
    }
  },

  /**
   * Обновление перерыва
   * Для: врача, регистратора
   * @param {string} breakId ID перерыва
   * @param {Object} breakData Данные для обновления
   * @returns {Promise} Промис с обновлённым перерывом
   */
  updateBreak: async (breakId, breakData) => {
    try {
      const response = await api.put(`/api/appointments/breaks/${breakId}/`, breakData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при обновлении перерыва:', error);
      throw error;
    }
  },

  /**
   * Удаление перерыва
   * Для: врача, регистратора
   * @param {string} breakId ID перерыва
   * @returns {Promise} Промис с результатом удаления
   */
  deleteBreak: async (breakId) => {
    try {
      const response = await api.delete(`/api/appointments/breaks/${breakId}/`);
      return response.data;
    } catch (error) {
      console.error('Ошибка при удалении перерыва:', error);
      throw error;
    }
  },

  /**
   * Получение срочных приёмов врача
   * Для: врача, регистратора
   * @param {string} doctorId ID врача
   * @returns {Promise} Промис со списком срочных приёмов
   */
  getUrgentAppointments: async (doctorId) => {
    try {
      const response = await api.get(`/api/appointments/urgent-appointments/`, { params: { doctor_id: doctorId } });
      return response.data;
    } catch (error) {
      console.error('Ошибка при получении срочных приёмов:', error);
      throw error;
    }
  },

  /**
   * Создание срочного приёма
   * Для: врача, регистратора
   * @param {Object} urgentData Данные срочного приёма
   * @returns {Promise} Промис с созданным срочным приёмом
   */
  createUrgentAppointment: async (urgentData) => {
    try {
      const response = await api.post(`/api/appointments/urgent-appointments/`, urgentData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при создании срочного приёма:', error);
      throw error;
    }
  },

  /**
   * Обновление срочного приёма
   * Для: врача, регистратора
   * @param {string} urgentId ID срочного приёма
   * @param {Object} urgentData Данные для обновления
   * @returns {Promise} Промис с обновлённым срочным приёмом
   */
  updateUrgentAppointment: async (urgentId, urgentData) => {
    try {
      const response = await api.put(`/api/appointments/urgent-appointments/${urgentId}/`, urgentData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при обновлении срочного приёма:', error);
      throw error;
    }
  },

  /**
   * Удаление срочного приёма
   * Для: врача, регистратора
   * @param {string} urgentId ID срочного приёма
   * @returns {Promise} Промис с результатом удаления
   */
  deleteUrgentAppointment: async (urgentId) => {
    try {
      const response = await api.delete(`/api/appointments/urgent-appointments/${urgentId}/`);
      return response.data;
    } catch (error) {
      console.error('Ошибка при удалении срочного приёма:', error);
      throw error;
    }
  },

  /**
   * Получение выходных дней врача
   * Для: врача, регистратора
   * @param {string} doctorId ID врача
   * @returns {Promise} Промис с данными выходных дней
   */
  getBlackouts: async (doctorId) => {
    try {
      console.log(`Запрос выходных дней врача ${doctorId}`);
      const response = await api.get('/api/appointments/blackouts/', {
        params: { doctor_id: doctorId }
      });
      console.log('Получены выходные дни врача:', response.data);
      
      // Обработка различных форматов ответа
      if (response.data.results) {
        return response.data.results;
      }
      return response.data;
    } catch (error) {
      console.error('Ошибка при загрузке выходных дней врача:', error);
      return [];
    }
  },

  /**
   * Создание нерабочего дня
   * Для: врача, регистратора
   * @param {Object} blackoutData Данные blackouts
   * @returns {Promise} Промис с созданным blackout
   */
  createBlackout: async (blackoutData) => {
    try {
      const response = await api.post(`/api/appointments/blackouts/`, blackoutData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при создании нерабочего дня:', error);
      throw error;
    }
  },

  /**
   * Обновление нерабочего дня
   * Для: врача, регистратора
   * @param {string} blackoutId ID blackout
   * @param {Object} blackoutData Данные для обновления
   * @returns {Promise} Промис с обновлённым blackout
   */
  updateBlackout: async (blackoutId, blackoutData) => {
    try {
      const response = await api.put(`/api/appointments/blackouts/${blackoutId}/`, blackoutData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при обновлении нерабочего дня:', error);
      throw error;
    }
  },

  /**
   * Удаление нерабочего дня
   * Для: врача, регистратора
   * @param {string} blackoutId ID blackout
   * @returns {Promise} Промис с результатом удаления
   */
  deleteBlackout: async (blackoutId) => {
    try {
      const response = await api.delete(`/api/appointments/blackouts/${blackoutId}/`);
      return response.data;
    } catch (error) {
      console.error('Ошибка при удалении нерабочего дня:', error);
      throw error;
    }
  },

  // Разрешить выбор пациентов без записи (для быстрого приема)
  addToQueue: async (patientId, doctorId) => {
    try {
      const response = await api.post('/api/appointments/queue/', {
        patient_id: patientId,
        doctor_id: doctorId
      });
      return response.data;
    } catch (error) {
      console.error('Ошибка при добавлении пациента в очередь:', error);
      throw error;
    }
  },

  /**
   * Получение детальной информации о записи
   * Для: врача, регистратора
   * @param {string} appointmentId ID записи
   * @returns {Promise} Промис с детальной информацией о записи
   */
  getAppointmentDetails: async (appointmentId) => {
    try {
      const response = await api.get(`/api/appointments/appointments/${appointmentId}/`, {
        params: { detailed: true }
      });
      console.log('Детальная информация о записи:', response.data);
      return response.data;
    } catch (error) {
      console.error(`Ошибка получения информации о записи ${appointmentId}:`, error);
      throw error;
    }
  },

  /**
   * Отмена записи
   * Для: врача, регистратора
   * @param {string} appointmentId ID записи
   * @param {Object} cancelData Данные для отмены (причина)
   * @returns {Promise} Промис с результатом операции
   */
  cancelAppointment: async (appointmentId, cancelData) => {
    try {
      const response = await api.post(`/api/appointments/appointments/${appointmentId}/cancel/`, cancelData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при отмене записи:', error);
      throw error;
    }
  }
};

export default DocAndRegAppointmentService;