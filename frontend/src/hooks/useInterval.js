import { useEffect, useRef } from 'react';

/**
 * Хук для запуска функции через определенные интервалы времени
 * @param {Function} callback Функция для запуска
 * @param {number} delay Интервал в миллисекундах или null, чтобы остановить
 */
const useInterval = (callback, delay) => {
  const savedCallback = useRef();

  // Запоминаем последнюю функцию
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  // Настраиваем интервал
  useEffect(() => {
    function tick() {
      savedCallback.current();
    }
    
    // Если задержка не null, запускаем интервал
    if (delay !== null) {
      const id = setInterval(tick, delay);
      return () => clearInterval(id);
    }
  }, [delay]);
};

export default useInterval; 