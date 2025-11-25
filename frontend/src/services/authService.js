import api from './api';

/**
 * Сервис для работы с аутентификацией и пользователями
 */
const authService = {
  /**
   * Вход пользователя
   * @param {string} email Email пользователя
   * @param {string} password Пароль пользователя
   * @returns {Promise} Промис с данными токенов
   */
  login: async (email, password) => {
    try {
      // console.log('Attempting login with:', { email }); // Удаляем логирование email
      const response = await api.post('/api/accounts/token/', { email, password });
      console.log('Успешный вход'); // Безопасное сообщение
      return response.data;
    } catch (error) {
      console.error('Login error details:', error.response?.data || error.message);
      throw error;
    }
  },
  
  /**
   * Регистрация нового пользователя
   * @param {Object} userData Данные пользователя для регистрации
   * @returns {Promise} Промис с данными созданного пользователя
   */
  register: async (userData) => {
    const response = await api.post('/api/accounts/register/', userData);
    return response.data;
  },
  
  /**
   * Получение данных текущего пользователя
   * @returns {Promise} Промис с данными пользователя
   */
  getCurrentUser: async () => {
    const response = await api.get('/api/accounts/user/');
    return response.data;
  },
  
  /**
   * Обновление токена доступа с помощью refresh токена
   * @param {string} refreshToken Refresh токен
   * @returns {Promise} Промис с новым токеном доступа
   */
  refreshToken: async (refreshToken) => {
    const response = await api.post('/api/accounts/token/refresh/', { refresh: refreshToken });
    return response.data;
  },
  
  /**
   * Обновление данных пользователя
   * @param {Object} userData Данные для обновления
   * @returns {Promise} Промис с обновленными данными пользователя
   */
  updateUser: async (userData) => {
    const response = await api.patch('/api/accounts/user/', userData);
    return response.data;
  },
  
  /**
   * Смена пароля пользователя
   * @param {string} oldPassword Старый пароль
   * @param {string} newPassword Новый пароль
   * @param {string} confirmPassword Подтверждение нового пароля
   * @returns {Promise} Промис с результатом операции
   */
  changePassword: async (oldPassword, newPassword, confirmPassword) => {
    const response = await api.post('/api/accounts/change-password/', {
      old_password: oldPassword,
      new_password: newPassword,
      confirm_password: confirmPassword
    });
    return response.data;
  },
  
  /**
   * Запрос на сброс пароля
   * @param {string} email Email пользователя
   * @returns {Promise} Промис с результатом операции
   */
  resetPasswordRequest: async (email) => {
    const response = await api.post('/api/accounts/reset-password-request/', { email });
    return response.data;
  },
  
  /**
   * Подтверждение сброса пароля
   * @param {string} token Токен сброса пароля
   * @param {string} password Новый пароль
   * @param {string} passwordConfirm Подтверждение нового пароля
   * @returns {Promise} Промис с результатом операции
   */
  resetPasswordConfirm: async (token, password, passwordConfirm) => {
    const response = await api.post('/api/accounts/reset-password-confirm/', {
      token,
      password,
      password_confirm: passwordConfirm
    });
    return response.data;
  },
  
  /**
   * Подтверждение email
   * @param {string} token Токен подтверждения email
   * @returns {Promise} Промис с результатом операции
   */
  verifyEmail: async (token) => {
    const response = await api.post('/api/accounts/verify-email/', { token });
    return response.data;
  },
  
  /**
   * Выход из системы (на клиентской стороне)
   * На серверной стороне нет необходимости в специальном API,
   * т.к. для JWT-аутентификации достаточно удалить токены на клиенте
   */
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
  },
  
  /**
   * Проверка наличия действующего токена
   * @returns {boolean} Возвращает true, если токен есть в localStorage
   */
  isAuthenticated: () => {
    return !!localStorage.getItem('token');
  },
  
  /**
   * Получение текущего токена
   * @returns {string|null} Токен из localStorage или null, если токена нет
   */
  getToken: () => {
    return localStorage.getItem('token');
  },
  
  /**
   * Проверяет, имеет ли текущий пользователь указанные разрешения
   * @param {string[]} permissions Массив кодов разрешений
   * @returns {Promise<boolean>} Промис с результатом проверки
   */
  checkPermissions: async (permissions) => {
    try {
      const response = await api.post('/api/accounts/check-permissions/', { 
        permissions 
      });
      return response.data.has_permissions;
    } catch (error) {
      console.error('Error checking permissions:', error);
      return false;
    }
  },
  
  /**
   * Получение информации о первом входе администратора
   * @returns {Promise} Промис с данными о статусе первого входа
   */
  checkAdminFirstLogin: async () => {
    const response = await api.get('/api/accounts/admin/check-first-login/');
    return response.data;
  },
  
  /**
   * Обновление профиля администратора
   * @param {Object} adminData Данные профиля администратора
   * @returns {Promise} Промис с обновленными данными
   */
  updateAdminProfile: async (adminData) => {
    const response = await api.put('/api/accounts/admin/profile/', adminData);
    return response.data;
  },
  
  /**
   * Повторная отправка письма подтверждения email
   * @param {string} email Email пользователя
   * @returns {Promise} Промис с результатом
   */
  resendConfirmation: async (email) => {
    const response = await api.post('/api/accounts/resend-confirmation/', { email });
    return response.data;
  },
};

export default authService; 