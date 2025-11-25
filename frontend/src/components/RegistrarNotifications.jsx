import React, { useEffect, useState } from 'react';
import { 
  IconButton, 
  Badge, 
  Menu, 
  MenuItem, 
  ListItemText, 
  ListItemSecondaryAction, 
  Button,
  Box,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Divider,
  Tooltip
} from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import { useNavigate } from 'react-router-dom';
import { useAppointment } from '../context/AppointmentContext';

export default function RegistrarNotifications() {
  const {
    registrarNotifications,
    registrarUnreadCount,
    fetchRegistrarNotifications,
    markRegistrarNotificationAsRead,
    confirmAppointment,
    cancelAppointment,
    markAllRegistrarNotificationsAsRead
  } = useAppointment();

  const [anchorEl, setAnchorEl] = useState(null);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Получаем только непрочитанные уведомления
  const unreadNotifications = registrarNotifications.filter(notification => !notification.is_read);

  useEffect(() => {
    fetchRegistrarNotifications();
    // eslint-disable-next-line
  }, []);

  const handleOpen = (event) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);

  // Извлечение ID заявки из текста уведомления
  const extractAppointmentId = (notification) => {
    console.log("Пытаемся извлечь ID из уведомления:", notification);

    // 1. Проверяем поле data, если оно есть
    if (notification.data && notification.data.appointment_id) {
      console.log("Найден ID в data:", notification.data.appointment_id);
      return notification.data.appointment_id;
    }
    
    // 2. Проверяем, есть ли ID в поле reference или entity_id
    if (notification.reference_id) {
      console.log("Найден ID в reference_id:", notification.reference_id);
      return notification.reference_id;
    }
    
    if (notification.entity_id) {
      console.log("Найден ID в entity_id:", notification.entity_id);
      return notification.entity_id;
    }
    
    // 3. Пробуем извлечь UUID из текста сообщения
    const uuidPattern = /\b([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/i;
    const uuidMatch = notification.message.match(uuidPattern);
    if (uuidMatch && uuidMatch[1]) {
      console.log("Найден UUID в тексте сообщения:", uuidMatch[1]);
      return uuidMatch[1];
    }
    
    // 4. Пытаемся найти номер заявки в тексте
    const idMatch = notification.message.match(/(?:заявка|запись|прием|приём)\s+(?:№|#)?\s*(\w+[-]?\w+)/i);
    if (idMatch && idMatch[1]) {
      console.log("Найден ID в тексте по шаблону заявки:", idMatch[1]);
      return idMatch[1];
    }
    
    // 5. Ищем ID пациента и отметку времени, чтобы попробовать найти заявку
    const patientMatch = notification.message.match(/пациента\s+(\w+\s+\w+)/i);
    const timeMatch = notification.message.match(/(\d{2}\.\d{2}\.\d{4}\s+\d{2}:\d{2})/);
    
    if (patientMatch && timeMatch) {
      console.log("Найдены данные пациента и время:", {
        patient: patientMatch[1],
        time: timeMatch[1]
      });
      // Здесь можно было бы добавить запрос к API для поиска записи по этим данным
      // но мы пока просто логируем и возвращаем заглушку
    }
    
    // 6. Последняя попытка: берем notification_id как временную замену
    // Это не будет работать для подтверждения/отмены, но поможет с отладкой
    if (notification.notification_id) {
      console.log("Берем notification_id как временную замену:", notification.notification_id);
      return notification.notification_id;
    }
    
    console.error("Не удалось извлечь ID заявки из уведомления");
    return null;
  };

  const handleConfirmRequest = (notification) => {
    setSelectedNotification(notification);
    setConfirmDialogOpen(true);
    handleClose();
  };

  const handleCancelRequest = (notification) => {
    setSelectedNotification(notification);
    setCancelDialogOpen(true);
    handleClose();
  };

  const handleCloseDialogs = () => {
    setConfirmDialogOpen(false);
    setCancelDialogOpen(false);
    setSelectedNotification(null);
    setCancelReason('');
  };

  const handleConfirmAppointment = async () => {
    if (!selectedNotification) return;
    
    setLoading(true);
    try {
      const appointmentId = extractAppointmentId(selectedNotification);
      if (!appointmentId) {
        console.error('Не удалось извлечь ID заявки из уведомления');
        return;
      }
      
      await confirmAppointment(appointmentId);
      await markRegistrarNotificationAsRead(selectedNotification.notification_id);
      await fetchRegistrarNotifications();
      handleCloseDialogs();
    } catch (error) {
      console.error('Ошибка при подтверждении заявки:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAppointment = async () => {
    if (!selectedNotification) return;
    
    setLoading(true);
    try {
      const appointmentId = extractAppointmentId(selectedNotification);
      if (!appointmentId) {
        console.error('Не удалось извлечь ID заявки из уведомления');
        return;
      }
      
      await cancelAppointment(appointmentId, { reason: cancelReason });
      await markRegistrarNotificationAsRead(selectedNotification.notification_id);
      await fetchRegistrarNotifications();
      handleCloseDialogs();
    } catch (error) {
      console.error('Ошибка при отклонении заявки:', error);
    } finally {
      setLoading(false);
    }
  };

  // Переход на страницу записей при клике на уведомление
  const goToAppointments = async (notification = null, event = null) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    
    // Если передано уведомление, отмечаем его как прочитанное
    if (notification) {
      await markRegistrarNotificationAsRead(notification.notification_id);
      await fetchRegistrarNotifications();
    }
    
    // Закрываем меню
    handleClose();
    
    // Переходим на страницу управления записями с фильтром "На рассмотрении"
    navigate('/appointments', { 
      state: { 
        defaultFilter: 'pending',
        fromNotification: true,
        autoHideAlert: 5000, // Автоматически скрыть сообщение через 5 секунд
        activeTab: 3 // Установить активную вкладку на 3 (вкладка "На рассмотрении")
      } 
    });
  };

  // Отметить все уведомления как прочитанные
  const markAllAsRead = async () => {
    if (unreadNotifications.length === 0) return;
    
    try {
      // Вызываем новый метод для отметки всех уведомлений как прочитанных
      await markAllRegistrarNotificationsAsRead();
      
      // Закрываем меню если больше нет непрочитанных уведомлений
      handleClose();
    } catch (error) {
      console.error('Ошибка при отметке уведомлений как прочитанных:', error);
    }
  };

  return (
    <>
      <Tooltip title="Уведомления">
        <IconButton 
          color="inherit" 
          onClick={handleOpen}
          sx={{ ml: 1 }}
        >
          <Badge badgeContent={registrarUnreadCount} color="error">
            <NotificationsIcon />
          </Badge>
        </IconButton>
      </Tooltip>
      <Menu 
        anchorEl={anchorEl} 
        open={Boolean(anchorEl)} 
        onClose={handleClose}
        PaperProps={{
          style: {
            maxHeight: 'calc(100vh - 100px)', // Устанавливаем максимальную высоту
            width: '350px',
            overflowY: 'auto'
          },
        }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <Box display="flex" justifyContent="space-between" alignItems="center" px={2} py={1}>
          <Typography variant="subtitle1" color="primary">
            Уведомления
          </Typography>
          {unreadNotifications.length > 0 && (
            <Button size="small" onClick={markAllAsRead}>
              Прочитать все
            </Button>
          )}
        </Box>
        
        <MenuItem onClick={(e) => goToAppointments(null, e)}>
          <Typography variant="subtitle2" color="primary">
            Управление записями
          </Typography>
        </MenuItem>
        
        <Divider />
        
        {unreadNotifications.length === 0 && (
          <MenuItem>
            <Typography variant="body2" color="textSecondary">
              Нет новых уведомлений
            </Typography>
          </MenuItem>
        )}
        
        {unreadNotifications.map((notification) => (
          <MenuItem 
            key={notification.notification_id} 
            sx={{ 
              display: 'block', 
              whiteSpace: 'normal', 
              py: 1, 
              borderBottom: '1px solid rgba(0,0,0,0.08)'
            }}
            onClick={(e) => goToAppointments(notification, e)}
          >
            <ListItemText
              primary={notification.message}
              secondary={new Date(notification.created_at).toLocaleString()}
              sx={{ mb: 1 }}
            />
            
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
              <Button 
                size="small" 
                onClick={(e) => {
                  e.stopPropagation(); // Предотвратить переход на страницу записей
                  markRegistrarNotificationAsRead(notification.notification_id);
                  fetchRegistrarNotifications();
                }}
              >
                Прочитано
              </Button>
            </Box>
          </MenuItem>
        ))}
      </Menu>

      {/* Диалог подтверждения заявки */}
      <Dialog open={confirmDialogOpen} onClose={handleCloseDialogs}>
        <DialogTitle>Подтверждение заявки</DialogTitle>
        <DialogContent>
          <Typography>
            Вы уверены, что хотите подтвердить эту заявку на прием?
          </Typography>
          {selectedNotification && (
            <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
              {selectedNotification.message}
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialogs} disabled={loading}>Отмена</Button>
          <Button 
            onClick={handleConfirmAppointment} 
            variant="contained" 
            color="primary"
            disabled={loading}
          >
            Подтвердить
          </Button>
        </DialogActions>
      </Dialog>

      {/* Диалог отклонения заявки */}
      <Dialog open={cancelDialogOpen} onClose={handleCloseDialogs}>
        <DialogTitle>Отклонение заявки</DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            Вы уверены, что хотите отклонить эту заявку на прием?
          </Typography>
          {selectedNotification && (
            <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
              {selectedNotification.message}
            </Typography>
          )}
          <TextField
            label="Причина отклонения"
            fullWidth
            multiline
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialogs} disabled={loading}>Отмена</Button>
          <Button 
            onClick={handleCancelAppointment} 
            variant="contained" 
            color="error"
            disabled={loading}
          >
            Отклонить
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}