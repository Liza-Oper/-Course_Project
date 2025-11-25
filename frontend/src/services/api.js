import axios from 'axios';

// Создаем экземпляр axios с базовыми настройками
const api = axios.create({
  // Удаляем baseURL, так как используем прокси в vite
  headers: {
    'Content-Type': 'application/json'
  },
  // Включаем отладочную информацию
  timeout: 10000
});

// Отладочный вывод для запросов
api.interceptors.request.use(
  (config) => {
    // Не логируем запросы к /api/accounts/user/ для уменьшения шума в консоли
    // и предотвращения возможной циклической логики
    if (!config.url.includes('/api/accounts/user/')) {
      console.log(`API Request: ${config.method.toUpperCase()} ${config.url}`);
    }
    
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Флаг для отслеживания активного обновления токена
let isRefreshing = false;
// Массив запросов, ожидающих обновление токена
let refreshSubscribers = [];

// Функция для обновления токена
const refreshTokenAndRetry = async (originalRequest) => {
  try {
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await axios.post('/api/accounts/token/refresh/', {
      refresh: refreshToken
    });

    const { access, refresh } = response.data;
    localStorage.setItem('token', access);
    if (refresh) {
      localStorage.setItem('refreshToken', refresh);
    }

    // Обновляем токен для оригинального запроса
    originalRequest.headers['Authorization'] = `Bearer ${access}`;
    
    // Возвращаем обновленный запрос
    return api(originalRequest);
  } catch (error) {
    console.error('Token refresh failed:', error);
    // Очищаем хранилище и перенаправляем на логин
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    
    // Если мы не на странице логина, перенаправляем
    if (!window.location.pathname.includes('/login')) {
      // Сохраняем текущий URL для возврата после авторизации
      const currentPath = window.location.pathname;
      window.location.href = `/login?returnUrl=${encodeURIComponent(currentPath)}`;
    }
    
    throw error;
  }
};

// Функция для добавления запроса в очередь ожидания
const subscribeTokenRefresh = (resolve) => {
  refreshSubscribers.push(resolve);
};

// Функция для выполнения всех ожидающих запросов после обновления токена
const onTokenRefreshed = (newToken) => {
  refreshSubscribers.forEach(resolve => resolve(newToken));
  refreshSubscribers = [];
};

// Отладочный вывод для ответов и обработка ошибок
api.interceptors.response.use(
  (response) => {
    // Не логируем ответы от /api/accounts/user/ для уменьшения шума в консоли
    if (!response.config.url.includes('/api/accounts/user/')) {
      console.log(`API Response: ${response.status} from ${response.config.url}`);
    }
    return response;
  },
  async (error) => {
    if (error.response) {
      // Не логируем ошибки от /api/accounts/user/ если это не критические ошибки (401, 403)
      const isCriticalError = error.response.status === 401 || error.response.status === 403;
      if (!error.config.url.includes('/api/accounts/user/') || isCriticalError) {
        console.error(`API Error ${error.response.status} from ${error.config.url}:`, error.response.data);
      }
    } else if (error.request) {
      console.error('API Error: No response received', error.request);
    } else {
      console.error('API Error:', error.message);
    }
    
    const originalRequest = error.config;
    
    // Если ошибка 401 (не авторизован) и запрос не повторный и не направлен на обновление токена
    if (error.response && error.response.status === 401 && 
        !originalRequest._retry && 
        !originalRequest.url.includes('/api/accounts/token/refresh/')) {
      
      // Если запрос на вход, не пытаемся обновить токен, просто отклоняем
      if (originalRequest.url.includes('/api/accounts/token/')) {
        return Promise.reject(error);
      }
      
      originalRequest._retry = true;
      
      // Если уже происходит обновление токена, добавляем запрос в очередь
      if (isRefreshing) {
        return new Promise((resolve) => {
          subscribeTokenRefresh((newToken) => {
            originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
            resolve(api(originalRequest));
          });
        });
      }
      
      // Начинаем процесс обновления токена
      isRefreshing = true;
      
      try {
        // Попытка обновить токен
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }
        
        const response = await axios.post('/api/accounts/token/refresh/', {
          refresh: refreshToken
        });
        
        const { access, refresh } = response.data;
        localStorage.setItem('token', access);
        if (refresh) {
          localStorage.setItem('refreshToken', refresh);
        }
        
        // Оповещаем все ожидающие запросы
        onTokenRefreshed(access);
        
        // Обновляем токен и повторяем оригинальный запрос
        originalRequest.headers['Authorization'] = `Bearer ${access}`;
        
        isRefreshing = false;
        return api(originalRequest);
      } catch (refreshError) {
        console.error('Token refresh error:', refreshError);
        // Если не удалось обновить токен, выходим из системы
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        
        // Если мы не на странице логина, перенаправляем
        if (!window.location.pathname.includes('/login')) {
          // Сохраняем текущий URL для возврата после авторизации
          const currentPath = window.location.pathname;
          window.location.href = `/login?returnUrl=${encodeURIComponent(currentPath)}`;
        }
        
        isRefreshing = false;
        return Promise.reject(refreshError);
      }
    }
    
    // Для ошибки 403, предоставляем больше информации о причине доступа
    if (error.response && error.response.status === 403) {
      // Расширенное логирование для отладки
      console.error('Ошибка доступа 403:', {
        url: error.config.url,
        method: error.config.method,
        data: error.response.data,
        headers: error.config.headers
      });
      
      // Если есть информация о необходимых ролях, добавляем её в ошибку
      if (error.response.data && error.response.data.required_roles) {
        error.requiredRoles = error.response.data.required_roles;
        console.error('Требуемые роли:', error.response.data.required_roles);
      }
      
      // Временно отключаем автоматическое перенаправление
      // if (!window.location.pathname.includes('/unauthorized')) {
      //   window.location.href = '/unauthorized';
      // }
    }
    
    // Для остальных ошибок просто отклоняем промис
    return Promise.reject(error);
  }
);

export default api; 