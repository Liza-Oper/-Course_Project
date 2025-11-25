import React, { createContext, useContext, useState, useCallback } from 'react';

const AppContext = createContext();

export const useApp = () => useContext(AppContext);

export const AppProvider = ({ children }) => {
  // Состояние для темы (светлая/темная)
  const [darkMode, setDarkMode] = useState(() => {
    const savedMode = localStorage.getItem('darkMode');
    return savedMode ? JSON.parse(savedMode) : false;
  });

  // Состояние для уведомлений
  const [notifications, setNotifications] = useState([]);
  
  // Состояние для индикатора загрузки на уровне приложения
  const [globalLoading, setGlobalLoading] = useState(false);
  
  // Переключение темы
  const toggleDarkMode = useCallback(() => {
    setDarkMode(prev => {
      const newValue = !prev;
      localStorage.setItem('darkMode', JSON.stringify(newValue));
      return newValue;
    });
  }, []);
  
  // Добавление уведомления
  const addNotification = useCallback((message, type = 'info', duration = 5000) => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message, type, duration }]);
    
    // Автоматическое скрытие уведомления
    if (duration > 0) {
      setTimeout(() => {
        removeNotification(id);
      }, duration);
    }
    
    return id;
  }, []);
  
  // Удаление уведомления
  const removeNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  }, []);
  
  // Очистка всех уведомлений
  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);
  
  // Обертка для глобального состояния загрузки
  const withLoading = useCallback(async (fn) => {
    setGlobalLoading(true);
    try {
      return await fn();
    } finally {
      setGlobalLoading(false);
    }
  }, []);

  const value = {
    darkMode,
    toggleDarkMode,
    notifications,
    addNotification,
    removeNotification,
    clearNotifications,
    globalLoading,
    setGlobalLoading,
    withLoading
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}; 