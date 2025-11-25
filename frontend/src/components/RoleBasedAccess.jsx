import React from 'react';
import { useAuth } from '../context/AuthContext';

/**
 * Компонент для условного рендеринга элементов интерфейса на основе роли пользователя
 * 
 * @param {Object} props - Свойства компонента
 * @param {string|string[]} props.requiredRoles - Роль или массив ролей, необходимых для отображения содержимого
 * @param {boolean} props.showUnauthorized - Показывать ли альтернативное содержимое при отсутствии доступа
 * @param {ReactNode} props.children - Содержимое, которое будет отображено при наличии доступа
 * @param {ReactNode} props.unauthorized - Альтернативное содержимое при отсутствии доступа
 * @returns {ReactNode} - Возвращает содержимое или null в зависимости от прав доступа
 */
const RoleBasedAccess = ({ 
  requiredRoles, 
  showUnauthorized = false, 
  unauthorized = null, 
  children 
}) => {
  const { currentUser, hasRole, loading } = useAuth();
  
  // Если данные пользователя загружаются, возвращаем null
  if (loading) {
    return null;
  }
  
  // Если пользователь не авторизован, показываем unauthorized содержимое или null
  if (!currentUser) {
    return showUnauthorized ? unauthorized : null;
  }
  
  // Если роли не требуются, показываем содержимое всем авторизованным пользователям
  if (!requiredRoles || 
      (Array.isArray(requiredRoles) && requiredRoles.length === 0)) {
    return children;
  }
  
  // Проверяем, имеет ли пользователь необходимую роль
  const hasAccess = hasRole(requiredRoles);
  
  if (hasAccess) {
    return children;
  }
  
  // Если нет доступа, возвращаем альтернативное содержимое или null
  return showUnauthorized ? unauthorized : null;
};

export default RoleBasedAccess; 