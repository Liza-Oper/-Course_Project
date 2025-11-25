import React, { createContext, useState, useEffect, useContext, useCallback, useRef } from 'react';
import { authService } from '../services';
import jwt_decode from 'jwt-decode';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from './AppContext';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

// Глобальная переменная ВНЕ компонента для отслеживания статуса запроса пользователя
// Это поможет избежать повторных запросов даже при размонтировании/монтировании компонента
let globalUserFetchStatus = {
  isInitializing: false,
  userFetched: false
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tokenExpiration, setTokenExpiration] = useState(null);
  const [refreshTokenTimeout, setRefreshTokenTimeout] = useState(null);
  const [hasAuthError, setHasAuthError] = useState(false);
  const [userDataFetched, setUserDataFetched] = useState(globalUserFetchStatus.userFetched);
  
  // Используем useRef для отслеживания статуса запроса внутри компонента
  const isInitializing = useRef(globalUserFetchStatus.isInitializing);
  const refreshTimerRef = useRef(null);
  
  const navigate = useNavigate();
  const location = useLocation();
  const { addNotification } = useApp();

  // Обработка ошибок API
  const handleApiError = (error) => {
    console.error('API Error in handleApiError:', error);
    
    if (error.response) {
      // Ошибка от сервера
      const { data, status } = error.response;
      
      if (status === 401) {
        // Проблема с аутентификацией
        if (data.detail && data.detail.includes('No active account')) {
          return "Неверный email или пароль"; 
        } else if (data.non_field_errors) {
          // Передаем ошибку как есть - для обработки на фронте
          return data;
        }
      }
      
      if (status === 400) {
        // Ошибка валидации
        return data;
      }
      
      return data.detail || "Произошла ошибка при обращении к серверу";
    }
    
    return "Не удалось соединиться с сервером. Проверьте интернет-соединение.";
  };

  // Функция для очистки таймера обновления токена
  const clearRefreshTokenTimer = useCallback(() => {
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
  }, []);

  // Функция для запуска таймера обновления токена
  const startRefreshTokenTimer = (token) => {
    clearRefreshTokenTimer();
    
    try {
      const tokenData = JSON.parse(atob(token.split('.')[1]));
      const expires = new Date(tokenData.exp * 1000);
      const timeout = expires.getTime() - Date.now() - (60 * 1000); // Обновляем за минуту до истечения
      
      if (timeout > 0) {
        refreshTimerRef.current = setTimeout(refreshTokenHandler, timeout);
      } else {
        // Если токен уже истек, пытаемся обновить его сейчас
        refreshTokenHandler();
      }
    } catch (error) {
      console.error('Ошибка при запуске таймера обновления токена:', error);
    }
  };

  // Обновление токена
  const refreshTokenHandler = useCallback(async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        logout();
        return;
      }
      
      const response = await authService.refreshToken(refreshToken);
      
      const { access, refresh } = response;
      localStorage.setItem('token', access);
      
      // Если сервер вернул новый refresh токен, сохраняем его
      if (refresh) {
        localStorage.setItem('refreshToken', refresh);
      }
      
      // Обновляем время истечения токена
      const decodedToken = jwt_decode(access);
      setTokenExpiration(decodedToken.exp * 1000);
      
      // Перезапускаем таймер
      startRefreshTokenTimer(access);
      
      return true;
    } catch (err) {
      console.error('Ошибка обновления токена:', err);
      logout();
      return false;
    }
  }, [clearRefreshTokenTimer, startRefreshTokenTimer]);

  // Разделяем инициализацию токена и получение пользователя
  useEffect(() => {
    // Проверяем глобальный статус, чтобы не инициализировать повторно
    if (globalUserFetchStatus.isInitializing) return;
    globalUserFetchStatus.isInitializing = true;
    isInitializing.current = true;

    console.log('AuthContext: Начало инициализации токена');
    
    const initializeAuth = async () => {
      try {
        const token = localStorage.getItem('token');
        
        if (!token) {
          setLoading(false);
          globalUserFetchStatus.isInitializing = false;
          isInitializing.current = false;
          navigate('/login', { replace: true });
          return;
        }
        
        try {
          // Проверяем срок действия токена
          const decodedToken = jwt_decode(token);
          const currentTime = Date.now();
          const expirationTime = decodedToken.exp * 1000;
          
          setTokenExpiration(expirationTime);
          
          if (expirationTime <= currentTime) {
            const refreshToken = localStorage.getItem('refreshToken');
            if (!refreshToken) {
              console.log('AuthContext: Токен истек, нет refresh token');
              logout();
              return;
            }
            
            // Пробуем обновить токен
            const response = await authService.refreshToken(refreshToken);
            localStorage.setItem('token', response.access);
            if (response.refresh) {
              localStorage.setItem('refreshToken', response.refresh);
            }
            
            // Обновляем время истечения токена
            const newDecodedToken = jwt_decode(response.access);
            setTokenExpiration(newDecodedToken.exp * 1000);
            
            // Запускаем таймер обновления
            startRefreshTokenTimer(response.access);
          } else {
            // Токен действителен, запускаем таймер
            startRefreshTokenTimer(token);
          }
          
          // Если пользователь еще не загружен и нет ошибок авторизации, загружаем его
          if (!globalUserFetchStatus.userFetched && !hasAuthError) {
            // Устанавливаем флаг, чтобы не загружать пользователя повторно при повторном монтировании
            try {
              const userData = await authService.getCurrentUser();
              setCurrentUser(userData);
              setUserDataFetched(true);
              globalUserFetchStatus.userFetched = true;
            } catch (userError) {
              console.error('Ошибка при загрузке пользователя:', userError);
              if (userError.response && (userError.response.status === 401 || userError.response.status === 403)) {
                logout();
              }
            }
          }
        } catch (err) {
          console.error('Ошибка при инициализации аутентификации:', err);
          logout();
        }
      } finally {
        setLoading(false);
        // Не сбрасываем глобальный флаг, чтобы предотвратить повторную инициализацию
        isInitializing.current = false;
      }
    };
    
    initializeAuth();
    
    return () => {
      clearRefreshTokenTimer();
      // НЕ сбрасываем глобальные флаги при размонтировании компонента
    };
  }, []); // Пустой массив зависимостей - только при монтировании

  // Упрощенный fetchUserData, который использует глобальный статус
  const fetchUserData = async (forceRefresh = false) => {
    // Если запрос уже выполнен и не требуется принудительное обновление - возвращаем текущего пользователя
    if (globalUserFetchStatus.userFetched && !forceRefresh) {
      return currentUser;
    }
    
    try {
      console.log('Получение данных пользователя...');
      const userData = await authService.getCurrentUser();
      console.log('Получены данные пользователя:', {
        id: userData.id,
        email: userData.email,
        role: userData.role,
        first_name: userData.first_name,
        last_name: userData.last_name
      });
      
      // Проверка наличия роли
      if (!userData.role) {
        console.error('ОШИБКА: Пользователь не имеет роли!', userData);
      }
      
      setCurrentUser({
        ...userData,
        role: typeof userData.role === 'string'
          ? userData.role.toLowerCase()
          : String(userData.role)
      });
      setUserDataFetched(true);
      globalUserFetchStatus.userFetched = true;
      return userData;
    } catch (err) {
      console.error('Ошибка при получении данных пользователя:', err);
      console.error('Статус ошибки:', err.response?.status);
      console.error('Данные ошибки:', err.response?.data);
      
      if (err.response && (err.response.status === 401 || err.response.status === 403)) {
        setHasAuthError(true);
        logout();
      }
      setError('Ошибка аутентификации');
      return null;
    }
  };

  // Вход пользователя
  const login = async (email, password) => {
    try {
      setLoading(true);
      setError(null);
      setHasAuthError(false);

      // Получаем токены
      const tokens = await authService.login(email, password);
      
      // Сохраняем токены
      localStorage.setItem('token', tokens.access);
      localStorage.setItem('refreshToken', tokens.refresh);
      
      // Устанавливаем время окончания токена доступа
      const tokenData = JSON.parse(atob(tokens.access.split('.')[1]));
      setTokenExpiration(tokenData.exp * 1000); // Переводим в миллисекунды
      
      // Запускаем таймер обновления токена
      startRefreshTokenTimer(tokens.access);
      
      // Получаем данные пользователя
      const userData = await authService.getCurrentUser();
      setCurrentUser(userData);
      
      // Проверяем, подтвержден ли email пользователя
      if (!userData.is_verified) {
        // Если email не подтвержден, сообщаем об этом
        const error = {
          non_field_errors: ['Учетная запись не активирована. Пожалуйста, подтвердите ваш email.']
        };
        throw { response: { data: error, status: 401 } };
      }
      
      // Сбрасываем ошибки
      setError(null);
      setHasAuthError(false);
      
      return true;
    } catch (err) {
      console.error('Login error:', err);
      
      // Обработка ответа от сервера с ошибками
      const errorMessage = handleApiError(err);
      
      if (errorMessage) {
        setError(errorMessage);
        setHasAuthError(true);
      }
      return false;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData, autoLogin = true) => {
    try {
      setLoading(true);
      setError(null);
      
      // Регистрируем нового пользователя
      const response = await authService.register(userData);
      
      // Сбрасываем ошибки
      setError(null);
      
      // После успешной регистрации выполняем вход, если autoLogin=true
      if (autoLogin) {
        return await login(userData.email, userData.password);
      }
      
      return true;
    } catch (err) {
      console.error('Ошибка регистрации:', err);
      
      // Обработка ответа от сервера с ошибками
      const errorMessage = handleApiError(err);
      
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Обновленная версия logout, которая сбрасывает глобальные флаги
  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    setCurrentUser(null);
    setTokenExpiration(null);
    setUserDataFetched(false);
    setHasAuthError(false);
    clearRefreshTokenTimer();
    // Сбрасываем глобальные флаги при выходе
    globalUserFetchStatus.isInitializing = false;
    globalUserFetchStatus.userFetched = false;
    isInitializing.current = false;
    navigate('/login', { replace: true });
    if (addNotification) {
      addNotification('Вы вышли из системы', 'info');
    }
  }, [clearRefreshTokenTimer, navigate, addNotification]);

  const updateProfile = async (userData) => {
    try {
      setLoading(true);
      setError(null);
      
      const updatedUser = await authService.updateUser(userData);
      setCurrentUser(updatedUser);
      
      if (addNotification) {
        addNotification('Профиль успешно обновлен', 'success');
      }
      
      return true;
    } catch (err) {
      console.error('Ошибка обновления профиля:', err);
      
      // Обработка ответа от сервера с ошибками
      const errorMessage = handleApiError(err);
      
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async (oldPassword, newPassword, confirmPassword) => {
    try {
      setLoading(true);
      setError(null);
      
      await authService.changePassword(oldPassword, newPassword, confirmPassword);
      
      if (addNotification) {
        addNotification('Пароль успешно изменен', 'success');
      }
      
      return true;
    } catch (err) {
      console.error('Ошибка смены пароля:', err);
      
      // Обработка ответа от сервера с ошибками
      const errorMessage = handleApiError(err);
      
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Функции проверки ролей
  const isPatient = useCallback(() => {
    if (!currentUser) return false;
    return typeof currentUser.role === 'string' ? 
      currentUser.role.toLowerCase() === 'patient' : 
      String(currentUser.role) === 'patient';
  }, [currentUser]);

  const isDoctor = useCallback(() => {
    if (!currentUser) return false;
    return typeof currentUser.role === 'string' ? 
      currentUser.role.toLowerCase() === 'doctor' : 
      String(currentUser.role) === 'doctor';
  }, [currentUser]);

  const isRegistrar = useCallback(() => {
    if (!currentUser) return false;
    return typeof currentUser.role === 'string' ? 
      currentUser.role.toLowerCase() === 'registrar' : 
      String(currentUser.role) === 'registrar';
  }, [currentUser]);

  const isLabStaff = useCallback(() => {
    if (!currentUser) return false;
    return typeof currentUser.role === 'string' ? 
      currentUser.role.toLowerCase() === 'lab_staff' : 
      String(currentUser.role) === 'lab_staff';
  }, [currentUser]);

  const isAdmin = useCallback(() => {
    if (!currentUser) return false;
    return typeof currentUser.role === 'string' ? 
      currentUser.role.toLowerCase() === 'admin' : 
      String(currentUser.role) === 'admin';
  }, [currentUser]);

  const hasRole = useCallback((requiredRoles) => {
    if (!currentUser) return false;
    
    // Нормализуем: строка → lower‑case, число → строка
    const norm = (r) =>
      typeof r === 'string' ? r.toLowerCase() : String(r);
    
    const wanted = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
    return wanted.map(norm).includes(norm(currentUser.role));
  }, [currentUser]);

  // Проверка авторизован ли пользователь
  const isAuthenticated = useCallback(() => {
    return !!currentUser;
  }, [currentUser]);

  // Повторная отправка письма подтверждения email
  const resendConfirmationEmail = async (email) => {
    try {
      setLoading(true);
      setError(null);
      const result = await authService.resendConfirmation(email);
      if (addNotification) {
        addNotification(result.detail || 'Письмо отправлено повторно', 'success');
      }
      return true;
    } catch (err) {
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      if (addNotification) {
        addNotification(errorMessage, 'error');
      }
      return false;
    } finally {
      setLoading(false);
    }
  };

  const value = {
    currentUser,
    loading,
    error,
    setError,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    hasRole,
    isPatient,
    isDoctor,
    isRegistrar,
    isLabStaff,
    isAdmin,
    isAuthenticated,
    refreshToken: refreshTokenHandler,
    resendConfirmationEmail
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 