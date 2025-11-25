import React from 'react';
import { 
  Box, 
  Card, 
  CardContent, 
  Typography, 
  Button, 
  Chip, 
  Avatar, 
  IconButton,
  Stack,
  Divider,
  useTheme
} from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import VideocamIcon from '@mui/icons-material/Videocam';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PhoneIcon from '@mui/icons-material/Phone';

/**
 * Компонент карточки записи на прием
 * @param {Object} props - Свойства компонента
 * @param {string} props.patientName - Имя пациента
 * @param {string} props.doctorName - Имя врача
 * @param {string} props.doctorSpecialty - Специальность врача
 * @param {string} props.appointmentType - Тип приема (очно/онлайн/телефон)
 * @param {string} props.appointmentDate - Дата приема
 * @param {string} props.appointmentTime - Время приема
 * @param {string} props.status - Статус приема
 * @param {string} props.patientAvatar - URL аватара пациента (опционально)
 * @param {string} props.doctorAvatar - URL аватара врача (опционально)
 * @param {Function} props.onCancel - Функция отмены приема
 * @param {Function} props.onReschedule - Функция переноса приема
 */
const AppointmentCard = ({
  patientName,
  doctorName,
  doctorSpecialty,
  appointmentType = 'clinic', // 'clinic', 'online', 'phone'
  appointmentDate,
  appointmentTime,
  status = 'scheduled', // 'scheduled', 'completed', 'cancelled', 'missed'
  patientAvatar,
  doctorAvatar,
  onCancel,
  onReschedule
}) => {
  const theme = useTheme();
  
  // Определяем стиль и текст для статуса
  const getStatusConfig = (status) => {
    const configs = {
      scheduled: { 
        label: 'Запланирован', 
        color: theme.palette.info.main,
        bgColor: theme.palette.info.main + '10' 
      },
      completed: { 
        label: 'Завершен', 
        color: theme.palette.success.main,
        bgColor: theme.palette.success.main + '10'  
      },
      cancelled: { 
        label: 'Отменен', 
        color: theme.palette.error.main,
        bgColor: theme.palette.error.main + '10'  
      },
      missed: { 
        label: 'Пропущен', 
        color: theme.palette.warning.main,
        bgColor: theme.palette.warning.main + '10'  
      }
    };
    
    return configs[status] || configs.scheduled;
  };
  
  // Получаем иконку для типа приема
  const getAppointmentTypeIcon = (type) => {
    switch (type) {
      case 'online':
        return <VideocamIcon fontSize="small" />;
      case 'phone':
        return <PhoneIcon fontSize="small" />;
      default:
        return <LocationOnIcon fontSize="small" />;
    }
  };
  
  // Текст для типа приема
  const getAppointmentTypeText = (type) => {
    switch (type) {
      case 'online':
        return 'Онлайн консультация';
      case 'phone':
        return 'Телефонная консультация';
      default:
        return 'Личный прием';
    }
  };
  
  const statusConfig = getStatusConfig(status);
  const typeIcon = getAppointmentTypeIcon(appointmentType);
  const typeText = getAppointmentTypeText(appointmentType);
  
  return (
    <Card
      sx={{
        borderRadius: 3,
        boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.05)',
        height: '100%',
        transition: 'transform 0.2s, box-shadow 0.2s',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0px 8px 16px rgba(0, 0, 0, 0.08)',
        },
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Chip 
            label={statusConfig.label}
            sx={{ 
              bgcolor: statusConfig.bgColor,
              color: statusConfig.color,
              fontWeight: 600,
              borderRadius: 1.5,
            }}
            size="small"
          />
          <IconButton size="small">
            <MoreVertIcon fontSize="small" />
          </IconButton>
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Avatar
            src={doctorAvatar}
            sx={{ width: 60, height: 60, mr: 2 }}
          />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {doctorName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {doctorSpecialty}
            </Typography>
          </Box>
        </Box>
        
        <Divider sx={{ my: 2 }} />
        
        <Stack spacing={1.5} sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <CalendarTodayIcon 
              fontSize="small" 
              sx={{ color: theme.palette.text.secondary, mr: 1.5 }} 
            />
            <Typography variant="body2">
              {appointmentDate}
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <AccessTimeIcon 
              fontSize="small" 
              sx={{ color: theme.palette.text.secondary, mr: 1.5 }} 
            />
            <Typography variant="body2">
              {appointmentTime}
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Box 
              sx={{ 
                color: theme.palette.text.secondary,
                mr: 1.5,
                display: 'flex',
                alignItems: 'center'
              }}
            >
              {typeIcon}
            </Box>
            <Typography variant="body2">
              {typeText}
            </Typography>
          </Box>
        </Stack>
        
        {status === 'scheduled' && (
          <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
            <Button 
              variant="outlined" 
              color="error" 
              size="small"
              fullWidth
              onClick={onCancel}
            >
              Отменить
            </Button>
            <Button 
              variant="contained" 
              color="primary"
              size="small"
              fullWidth
              onClick={onReschedule}
            >
              Перенести
            </Button>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default AppointmentCard; 