import api from './api';

/**
 * Сервис для работы с лабораторными результатами
 */
const labResultsService = {
  /**
   * Получение всех лабораторных результатов текущего пользователя
   * @param {Object} params Параметры запроса (фильтрация, пагинация)
   * @returns {Promise} Промис со списком результатов
   */
  getUserLabResults: async (params = {}) => {
    const response = await api.get('/lab_results/results/', { params });
    return response.data;
  },
  
  /**
   * Получение всех лабораторных результатов текущего пациента
   * @param {Object} params Параметры запроса (фильтрация, пагинация)
   * @returns {Promise} Промис со списком результатов
   */
  getPatientLabResults: async (params = {}) => {
    try {
      const response = await api.get('/api/lab-results/my-lab-results/', { params });
      return response.data;
    } catch (error) {
      console.error('Ошибка получения результатов анализов пациента:', error);
      throw error;
    }
  },
  
  /**
   * Получение всех лабораторных результатов, созданных текущим сотрудником лаборатории
   * @param {Object} params Параметры запроса (фильтрация, пагинация)
   * @returns {Promise} Промис со списком результатов
   */
  getStaffCreatedResults: async (params = {}) => {
    try {
      const response = await api.get('/api/lab-results/lab-results/', { params });
      return response.data;
    } catch (error) {
      console.error('Ошибка получения результатов анализов, созданных сотрудником:', error);
      throw error;
    }
  },
  
  /**
   * Получение списка всех лабораторных результатов (для сотрудников лаборатории)
   * @param {Object} params Параметры запроса (фильтрация, пагинация)
   * @returns {Promise} Промис со списком результатов
   */
  getAllLabResults: async (params = {}) => {
    try {
      const response = await api.get('/api/lab-results/lab-results/', { params });
      return response.data;
    } catch (error) {
      console.error('Ошибка получения всех результатов анализов:', error);
      throw error;
    }
  },
  
  /**
   * Получение списка направлений на анализы (для сотрудников лаборатории)
   * @param {Object} params Параметры запроса (фильтрация, пагинация)
   * @returns {Promise} Промис со списком направлений
   */
  getTestReferrals: async (params = {}) => {
    try {
      const response = await api.get('/api/lab-results/test-referrals/', { params });
      return response.data;
    } catch (error) {
      console.error('Ошибка получения направлений на анализы:', error);
      throw error;
    }
  },
  
  /**
   * Создание результата анализа на основе направления (для сотрудников лаборатории)
   * @param {string} referralId ID направления
   * @param {Object} resultData Данные для создания результата
   * @returns {Promise} Промис с данными созданного результата
   */
  createLabResultFromReferral: async (referralId, resultData = {}) => {
    try {
      const response = await api.post(`/api/lab-results/test-referrals/${referralId}/create-result/`, resultData);
      return response.data;
    } catch (error) {
      console.error('Ошибка при создании результата анализа на основе направления:', error);
      throw error;
    }
  },
  
  /**
   * Получение детальной информации о лабораторном результате
   * @param {string} resultId ID результата
   * @returns {Promise} Промис с данными результата
   */
  getLabResultById: async (resultId) => {
    const response = await api.get(`/api/lab-results/lab-results/${resultId}/`);
    return response.data;
  },
  
  /**
   * Создание нового лабораторного результата (для сотрудников лаборатории)
   * @param {Object} resultData Данные для создания результата
   * @returns {Promise} Промис с данными созданного результата
   */
  createLabResult: async (resultData) => {
    // Используем FormData для отправки файлов
    const formData = new FormData();
    
    // Добавляем текстовые поля
    Object.keys(resultData).forEach(key => {
      if (key !== 'files') {
        if (key === 'results_data') {
          formData.append('results_data', JSON.stringify(resultData.results_data));
        } else {
          formData.append(key, resultData[key]);
        }
      }
    });
    
    // Добавляем файлы
    if (resultData.files) {
      resultData.files.forEach(file => {
        formData.append('files', file);
      });
    }
    
    const response = await api.post('/api/lab-results/lab-results/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    
    return response.data;
  },
  
  /**
   * Обновление существующего лабораторного результата (для сотрудников лаборатории)
   * @param {string} resultId ID результата
   * @param {Object} resultData Данные для обновления результата
   * @returns {Promise} Промис с обновленными данными результата
   */
  updateLabResult: async (resultId, resultData) => {
    // Используем FormData для отправки файлов
    const formData = new FormData();
    
    // Добавляем текстовые поля
    Object.keys(resultData).forEach(key => {
      if (key !== 'files') {
        if (key === 'results_data') {
          formData.append('results_data', JSON.stringify(resultData.results_data));
        } else {
          formData.append(key, resultData[key]);
        }
      }
    });
    
    // Добавляем файлы
    if (resultData.files) {
      resultData.files.forEach(file => {
        formData.append('files', file);
      });
    }
    
    const response = await api.patch(`/api/lab-results/lab-results/${resultId}/`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    
    return response.data;
  },
  
  /**
   * Удаление лабораторного результата (для сотрудников лаборатории)
   * @param {string} resultId ID результата
   * @returns {Promise} Промис с результатом операции
   */
  deleteLabResult: async (resultId) => {
    const response = await api.delete(`/api/lab-results/lab-results/${resultId}/`);
    return response.data;
  },
  
  /**
   * Получение типов лабораторных тестов
   * @returns {Promise} Промис со списком типов тестов
   */
  getTestTypes: async () => {
    const response = await api.get('/api/lab-results/test-types/');
    return response.data;
  },
  
  /**
   * Скачивание файла лабораторного результата
   * @param {string} fileId ID файла или URL файла
   * @returns {Promise} Промис с blob-объектом файла
   */
  downloadResultFile: async (fileId) => {
    // Проверяем, передан ли полный URL или только ID
    let url = fileId;
    if (!fileId.startsWith('http')) {
      url = `/api/lab-results/files/${fileId}/`;
    }
    
    const response = await api.get(url, {
      responseType: 'blob'
    });
    return response.data;
  },
  
  /**
   * Пометить результат анализа как просмотренный
   * @param {string} resultId ID результата анализа
   * @returns {Promise} Промис с результатом операции
   */
  markResultAsViewed: async (resultId) => {
    try {
      const response = await api.post(`/api/lab-results/lab-results/${resultId}/mark-viewed/`);
      return response.data;
    } catch (error) {
      console.error('Ошибка при пометке результата как просмотренного:', error);
      // Fallback, если API отсутствует
      return { success: false, error: error.message };
    }
  },
  
  /**
   * Получение количества непрочитанных уведомлений
   * @returns {Promise} Промис с количеством непрочитанных уведомлений
   */
  getUnreadNotificationsCount: async () => {
    try {
      const response = await api.get('/api/lab-results/unread-notifications-count/');
      console.log('Количество непрочитанных уведомлений:', response.data);
      return response.data.count || 0;
    } catch (error) {
      console.error('Ошибка при получении количества непрочитанных уведомлений:', error);
      if (error.response) {
        console.error('Детали ошибки:', error.response.status, error.response.data);
      }
      return 0;
    }
  },
  
  /**
   * Получение последних уведомлений пользователя
   * @param {number} limit Количество уведомлений
   * @returns {Promise} Промис со списком уведомлений
   */
  getLatestNotifications: async (limit = 10) => {
    try {
      const response = await api.get('/api/lab-results/notifications/', {
        params: { limit }
      });
      console.log('Полученные уведомления:', response.data);
      
      // Нормализация данных - проверяем различные форматы ответа
      if (Array.isArray(response.data)) {
        return response.data;
      } else if (response.data && response.data.results && Array.isArray(response.data.results)) {
        return response.data.results;
      } else if (response.data && typeof response.data === 'object') {
        // Если это объект одного уведомления, оборачиваем его в массив
        return [response.data];
      }
      return [];
    } catch (error) {
      console.error('Ошибка при получении уведомлений:', error);
      if (error.response) {
        console.error('Детали ошибки:', error.response.status, error.response.data);
      }
      return [];
    }
  },
  
  /**
   * Отметить все уведомления как прочитанные
   * @returns {Promise} Промис с результатом операции
   */
  markAllNotificationsAsRead: async () => {
    try {
      const response = await api.post('/api/lab-results/notifications/mark-read/');
      console.log('Результат отметки всех уведомлений как прочитанных:', response.data);
      return response.data;
    } catch (error) {
      console.error('Ошибка при отметке всех уведомлений как прочитанных:', error);
      if (error.response) {
        console.error('Детали ошибки:', error.response.status, error.response.data);
      }
      return { success: false, error: error.message };
    }
  },
  
  /**
   * Отметить конкретные уведомления как прочитанные
   * @param {Array} notificationIds Массив ID уведомлений
   * @returns {Promise} Промис с результатом операции
   */
  markNotificationsAsRead: async (notificationIds) => {
    try {
      if (!notificationIds || (Array.isArray(notificationIds) && notificationIds.length === 0)) {
        console.warn('Не переданы ID уведомлений для отметки как прочитанных');
        return { success: true };
      }
      
      // Преобразуем одиночный ID в массив
      const ids = Array.isArray(notificationIds) ? notificationIds : [notificationIds];
      
      const response = await api.post('/api/lab-results/notifications/mark-read/', {
        notification_ids: ids
      });
      console.log('Результат отметки уведомлений как прочитанных:', response.data);
      return response.data;
    } catch (error) {
      console.error('Ошибка при отметке уведомлений как прочитанных:', error);
      if (error.response) {
        console.error('Детали ошибки:', error.response.status, error.response.data);
      }
      return { success: false, error: error.message };
    }
  },
  
  /**
   * Получить список типов анализов
   * @returns {Promise<Array>} Список типов анализов
   */
  getLabTestTypes: async () => {
    try {
      const response = await api.get('/api/lab-results/test-types/');
      return response.data;
    } catch (error) {
      console.error('Ошибка при получении типов анализов:', error);
      throw error;
    }
  },
  
  /**
   * Получение истории изменений результата анализа
   * @param {string} resultId ID результата анализа
   * @returns {Promise} Промис со списком изменений
   */
  getLabResultHistory: async (resultId) => {
    try {
      const response = await api.get(`/api/lab-results/lab-results/${resultId}/history/`);
      return response.data;
    } catch (error) {
      console.error('Ошибка при получении истории результата анализа:', error);
      return [];
    }
  },
  
  /**
   * Отправка результата анализа врачу
   * @param {string} resultId ID результата анализа
   * @returns {Promise} Промис с результатом операции
   */
  sendToDoctor: async (resultId) => {
    try {
      const response = await api.post(`/api/lab-results/lab-results/${resultId}/send-to-doctor/`);
      return response.data;
    } catch (error) {
      console.error('Ошибка при отправке результата врачу:', error);
      throw error;
    }
  },
  
  /**
   * Отправка результата анализа пациенту
   * @param {string} resultId ID результата анализа
   * @returns {Promise} Промис с результатом операции
   */
  sendToPatient: async (resultId) => {
    try {
      const response = await api.post(`/api/lab-results/lab-results/${resultId}/send-to-patient/`);
      return response.data;
    } catch (error) {
      console.error('Ошибка при отправке результата пациенту:', error);
      throw error;
    }
  },
  
  /**
   * Получение всех лабораторных результатов по patientId (для врача/регистратора)
   * @param {string} patientId
   * @param {Object} params
   * @returns {Promise}
   */
  getLabResultsByPatient: async (patientId, params = {}) => {
    try {
      const response = await api.get(`/api/lab-results/patient-lab-results/${patientId}/`, { params });
      return response.data;
    } catch (error) {
      console.error('Ошибка получения анализов по patientId:', error);
      throw error;
    }
  }
};

export default labResultsService; 