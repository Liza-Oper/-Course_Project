import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { labResultsService } from '../services';
import { useApp } from './AppContext';
import { useAuth } from './AuthContext';

const LabResultsContext = createContext();

export const useLabResults = () => useContext(LabResultsContext);

export const LabResultsProvider = ({ children }) => {
  const { addNotification, withLoading } = useApp();
  const { currentUser, isPatient, isLabStaff } = useAuth();
  
  const [labResults, setLabResults] = useState([]);
  const [myResults, setMyResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasResultsError, setHasResultsError] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  
  // Загрузка списка результатов анализов
  const fetchLabResults = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await labResultsService.getLabResults(params);
      const data = Array.isArray(response) ? response : (response.results || []);
      setLabResults(data);
      setLastUpdated(new Date());
      return data;
    } catch (err) {
      console.error('Ошибка при получении результатов анализов:', err);
      setError('Не удалось загрузить список результатов анализов');
      addNotification('Не удалось загрузить список результатов анализов', 'error');
      return [];
    } finally {
      setLoading(false);
    }
  }, [addNotification]);
  
  // Загрузка списка результатов анализов текущего пользователя
  const fetchMyResults = useCallback(async () => {
    if (!currentUser || hasResultsError) return [];
    try {
      setLoading(true);
      setError(null);
      let data = [];
      if (isPatient()) {
        try {
          const response = await labResultsService.getPatientLabResults();
          data = Array.isArray(response) ? response : (response.results || []);
        } catch (err) {
          console.log('LabResultsContext: Ошибка получения результатов пациента', err);
          setHasResultsError(true);
          if (err.response && err.response.status === 404) {
            setMyResults([]);
            return [];
          }
          throw err;
        }
      } else if (isLabStaff()) {
        const response = await labResultsService.getStaffCreatedResults();
        data = Array.isArray(response) ? response : (response.results || []);
      }
      // Проверка на новые результаты анализов
      if (lastUpdated) {
        const newReadyResults = data.filter(
          result =>
            result.status === 'ready' &&
            new Date(result.updated_at) > lastUpdated &&
            !result.viewed
        );
        if (newReadyResults.length > 0) {
          newReadyResults.forEach(result => {
            addNotification(`Готов результат анализа: ${result.analysis_type}`, 'info');
          });
          setUnreadNotifications(prev => [...prev, ...newReadyResults]);
        }
      }
      setMyResults(data);
      setLastUpdated(new Date());
      return data;
    } catch (err) {
      console.error('Ошибка при получении моих результатов анализов:', err);
      setError('Не удалось загрузить список ваших результатов анализов');
      addNotification('Не удалось загрузить список ваших результатов анализов', 'error');
      return [];
    } finally {
      setLoading(false);
    }
  }, [currentUser, isPatient, isLabStaff, addNotification, hasResultsError]);
  
  // Получение конкретного результата анализа
  const getLabResult = useCallback(async (resultId) => {
    return withLoading(async () => {
      try {
        setError(null);
        const result = await labResultsService.getLabResultById(resultId);
        return result;
      } catch (err) {
        console.error('Ошибка при получении результата анализа:', err);
        setError('Не удалось получить результат анализа');
        addNotification('Не удалось получить результат анализа', 'error');
        throw err;
      }
    });
  }, [withLoading, addNotification]);
  
  // Создание нового результата анализа
  const createLabResult = useCallback(async (resultData) => {
    return withLoading(async () => {
      try {
        setError(null);
        const result = await labResultsService.createLabResult(resultData);
        
        // Обновляем список результатов
        setMyResults(prev => [result, ...prev]);
        
        addNotification('Результат анализа успешно создан', 'success');
        return result;
      } catch (err) {
        console.error('Ошибка при создании результата анализа:', err);
        setError('Не удалось создать результат анализа');
        addNotification('Не удалось создать результат анализа', 'error');
        throw err;
      }
    });
  }, [withLoading, addNotification]);
  
  // Обновление результата анализа
  const updateLabResult = useCallback(async (resultId, resultData) => {
    return withLoading(async () => {
      try {
        setError(null);
        const updatedResult = await labResultsService.updateLabResult(resultId, resultData);
        
        // Обновляем список результатов
        setMyResults(prev => 
          prev.map(result => 
            result.id === resultId ? updatedResult : result
          )
        );
        
        addNotification('Результат анализа успешно обновлен', 'success');
        return updatedResult;
      } catch (err) {
        console.error('Ошибка при обновлении результата анализа:', err);
        setError('Не удалось обновить результат анализа');
        addNotification('Не удалось обновить результат анализа', 'error');
        throw err;
      }
    });
  }, [withLoading, addNotification]);
  
  // Отметка результата как просмотренного
  const markResultAsViewed = useCallback(async (resultId) => {
    try {
      // Если у нас есть API для отметки результата как просмотренного
      await labResultsService.markResultAsViewed(resultId);
      
      // Обновляем локальное состояние
      setMyResults(prev => 
        prev.map(result => 
          result.result_id === resultId ? { ...result, viewed: true } : result
        )
      );
      
      // Обновляем список непрочитанных уведомлений
      setUnreadNotifications(prev => 
        prev.filter(notification => notification.result_id !== resultId)
      );
      
      return true;
    } catch (err) {
      console.error('Ошибка при отметке результата как просмотренного:', err);
      
      // Если API недоступно или возникла ошибка, все равно обновляем локальное состояние
      setMyResults(prev => 
        prev.map(result => 
          result.result_id === resultId ? { ...result, viewed: true } : result
        )
      );
      
      // Обновляем список непрочитанных уведомлений
      setUnreadNotifications(prev => 
        prev.filter(notification => notification.result_id !== resultId)
      );
      
      return true;
    }
  }, []);
  
  // Получение количества непрочитанных уведомлений
  const fetchUnreadNotificationsCount = useCallback(async () => {
    try {
      const count = await labResultsService.getUnreadNotificationsCount();
      return count;
    } catch (err) {
      console.error('Ошибка при получении количества непрочитанных уведомлений:', err);
      return 0;
    }
  }, []);
  
  // Автоматическая загрузка результатов при монтировании компонента
  useEffect(() => {
    if (currentUser && !hasResultsError) {
      fetchMyResults();
      const intervalId = setInterval(() => {
        fetchMyResults();
      }, 300000); // Каждые 5 минут
      return () => clearInterval(intervalId);
    }
  }, [currentUser, hasResultsError]);
  
  const value = {
    labResults,
    myResults,
    loading,
    error,
    unreadNotifications,
    fetchLabResults,
    fetchMyResults,
    getLabResult,
    createLabResult,
    updateLabResult,
    markResultAsViewed,
    fetchUnreadNotificationsCount
  };
  
  return (
    <LabResultsContext.Provider value={value}>
      {children}
    </LabResultsContext.Provider>
  );
}; 