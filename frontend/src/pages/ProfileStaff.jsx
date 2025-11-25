import React, { useState, useEffect } from 'react';
import { 
  Container, 
  Typography, 
  Box, 
  Divider,
  Avatar,
  Stack,
  Card,
  CardContent,
  CardHeader,
  Chip,
  CircularProgress,
  useMediaQuery
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import AllAppointmentService from '../services/for_appointments/All_Roles';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import CakeIcon from '@mui/icons-material/Cake';
import WcIcon from '@mui/icons-material/Wc';
import AlternateEmailIcon from '@mui/icons-material/AlternateEmail';
import PhoneIcon from '@mui/icons-material/Phone';
import BadgeIcon from '@mui/icons-material/Badge';
import ScienceIcon from '@mui/icons-material/Science';
import { useTheme } from '@mui/material/styles';

const ProfileStaff = () => {
  const { currentUser } = useAuth();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  useEffect(() => {
    // Функция для загрузки данных о враче, если текущий пользователь - врач
    const fetchDoctorData = async () => {
      if (currentUser && currentUser.role === 'doctor') {
        setLoading(true);
        setError(null);
        try {
          // Логируем объект currentUser для отладки
          console.log('currentUser:', currentUser);
          
          // Проверяем доступность ID в разных полях
          const doctorId = currentUser.doctor_id || 
                           currentUser.id || 
                           currentUser.user_id;
          
          console.log('Используемый doctorId:', doctorId);
          
          if (!doctorId) {
            throw new Error('ID врача не найден в данных пользователя');
          }
          
          // Используем реальный API-запрос для получения данных о враче
          const doctorData = await AllAppointmentService.getDoctorById(doctorId);
          console.log('Загруженная информация о враче:', doctorData);
          setDoctor(doctorData);
          setLoading(false);
        } catch (error) {
          console.error("Ошибка при загрузке данных о враче:", error);
          setError(`Не удалось загрузить данные врача: ${error.message}`);
          setLoading(false);
        }
      }
    };

    fetchDoctorData();
  }, [currentUser]);

  // Определяем цвет и иконку в зависимости от роли
  const getRoleConfig = (role) => {
    switch(role) {
      case 'doctor':
        return { 
          icon: <MedicalServicesIcon />, 
          label: 'Врач', 
          color: 'primary',
          borderColor: '#1976d2'
        };
      case 'registrar':
        return { 
          icon: <AssignmentIndIcon />, 
          label: 'Регистратор', 
          color: 'success',
          borderColor: '#388e3c'
        };
      case 'lab_staff':
        return { 
          icon: <ScienceIcon />, 
          label: 'Лаборант', 
          color: 'secondary',
          borderColor: '#9c27b0'
        };
    }
  };

  // Получаем конфигурацию для текущей роли
  const roleConfig = currentUser ? getRoleConfig(currentUser.role) : getRoleConfig('default');

  // Логируем объект currentUser для отладки
  console.log('Рендеринг ProfileStaff, currentUser:', currentUser);

  if (!currentUser) {
    return (
      <Container maxWidth="md">
        <Typography>Загрузка данных пользователя...</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: isMobile ? 2 : 4, px: isMobile ? 0.5 : 2 }}>
      <Stack spacing={isMobile ? 2 : 4}>
        {/* Заголовок и аватар */}
        <Box sx={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'center' : 'center', gap: isMobile ? 2 : 3 }}>
          <Avatar 
            src={currentUser.photo}
            sx={{ width: isMobile ? 70 : 100, height: isMobile ? 70 : 100, border: `3px solid ${roleConfig.borderColor}` }}
          />
          <Box sx={{ textAlign: isMobile ? 'center' : 'left', mt: isMobile ? 1 : 0 }}>
            <Typography variant={isMobile ? 'h6' : 'h4'} component="h1">
              Профиль сотрудника
            </Typography>
            <Chip 
              icon={roleConfig.icon} 
              label={roleConfig.label} 
              color={roleConfig.color} 
              sx={{ mt: 1, fontSize: isMobile ? '0.9rem' : '1rem', height: isMobile ? 28 : 32 }}
            />
          </Box>
        </Box>

        {/* Персональные данные */}
        <Card elevation={3} sx={{ p: isMobile ? 0.5 : 0 }}>
          <CardHeader title="Персональные данные" sx={{ pb: isMobile ? 0 : 2, pt: isMobile ? 1 : 2 }} />
          <CardContent sx={{ p: isMobile ? 1 : 2 }}>
            <Stack spacing={isMobile ? 1.2 : 2}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 1 : 2 }}>
                <BadgeIcon color="action" />
                <Typography variant={isMobile ? 'body2' : 'body1'}>
                  <strong>Имя:</strong> {currentUser.last_name} {currentUser.first_name} {currentUser.patronymic || ''}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 1 : 2 }}>
                <AlternateEmailIcon color="action" />
                <Typography variant={isMobile ? 'body2' : 'body1'}>
                  <strong>Email:</strong> {currentUser.email}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 1 : 2 }}>
                <PhoneIcon color="action" />
                <Typography variant={isMobile ? 'body2' : 'body1'}>
                  <strong>Телефон:</strong> {currentUser.phone || 'Не указан'}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 1 : 2 }}>
                <WcIcon color="action" />
                <Typography variant={isMobile ? 'body2' : 'body1'}>
                  <strong>Пол:</strong> {currentUser.gender ? (currentUser.gender === 'male' ? 'мужской' : 'женский') : 'Не указан'}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 1 : 2 }}>
                <CakeIcon color="action" />
                <Typography variant={isMobile ? 'body2' : 'body1'}>
                  <strong>Дата рождения:</strong> {currentUser.birth_date || 'Не указана'}
                </Typography>
              </Box>
            </Stack>
          </CardContent>
        </Card>

        {/* Информация врача */}
        {currentUser.role === 'doctor' && (
          <Card elevation={3} sx={{ p: isMobile ? 0.5 : 0 }}>
            <CardHeader 
              title="Информация врача" 
              avatar={<MedicalServicesIcon color="primary" />} 
              sx={{ pb: isMobile ? 0 : 2, pt: isMobile ? 1 : 2 }}
            />
            <CardContent sx={{ p: isMobile ? 1 : 2 }}>
              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
                  <CircularProgress size={isMobile ? 18 : 24} />
                </Box>
              ) : error ? (
                <Typography variant={isMobile ? 'body2' : 'body1'} color="error">
                  {error}
                </Typography>
              ) : doctor ? (
                <>
                  <Typography variant={isMobile ? 'body2' : 'body1'}>
                    <strong>Специальность:</strong> {doctor.specialization_name || 'Не указана'}
                  </Typography>
                  <Divider sx={{ my: isMobile ? 1 : 2 }}/>
                  <Typography variant={isMobile ? 'body2' : 'body1'}>
                    <strong>Стаж работы:</strong> {doctor.experience_years ? `${doctor.experience_years} лет` : 'Не указан'}
                  </Typography>
                  <Typography variant={isMobile ? 'body2' : 'body1'}>
                    <strong>Образование:</strong> {doctor.education || 'Не указано'}
                  </Typography>
                  {doctor.bio && (
                    <>
                      <Divider sx={{ my: isMobile ? 1 : 2 }}/>
                      <Typography variant={isMobile ? 'body2' : 'body1'}>
                        <strong>О себе:</strong> {doctor.bio}
                      </Typography>
                    </>
                  )}
                </>
              ) : (
                <Typography variant={isMobile ? 'body2' : 'body1'} color="text.secondary">
                  Информация о враче не найдена
                </Typography>
              )}
            </CardContent>
          </Card>
        )}

        {/* Информация регистратора */}
        {currentUser.role === 'registrar' && (
          <Card elevation={3} sx={{ p: isMobile ? 0.5 : 0 }}>
            <CardHeader 
              title="Информация регистратора" 
              avatar={<AssignmentIndIcon color="success" />} 
              sx={{ pb: isMobile ? 0 : 2, pt: isMobile ? 1 : 2 }}
            />
            <CardContent sx={{ p: isMobile ? 1 : 2 }}>
              <Typography variant={isMobile ? 'body2' : 'body1'}>
                <strong>Отделение:</strong> {currentUser.department || 'Общее'}
              </Typography>
              <Divider sx={{ my: isMobile ? 1 : 2 }}/>
              <Typography variant={isMobile ? 'body2' : 'body1'}>
                <strong>График работы:</strong> {currentUser.schedule || 'Стандартный'}
              </Typography>
            </CardContent>
          </Card>
        )}

        {/* Информация лаборанта */}
        {currentUser.role === 'labstaff' && (
          <Card elevation={3} sx={{ p: isMobile ? 0.5 : 0 }}>
            <CardHeader 
              title="Информация лаборанта" 
              avatar={<ScienceIcon color="secondary" />} 
              sx={{ pb: isMobile ? 0 : 2, pt: isMobile ? 1 : 2 }}
            />
            <CardContent sx={{ p: isMobile ? 1 : 2 }}>
              <Typography variant={isMobile ? 'body2' : 'body1'}>
                <strong>Лаборатория:</strong> {currentUser.laboratory_name || 'Общая'}
              </Typography>
              <Divider sx={{ my: isMobile ? 1 : 2 }}/>
              <Typography variant={isMobile ? 'body2' : 'body1'}>
                <strong>Специализация:</strong> {currentUser.laboratory_specialization || 'Не указана'}
              </Typography>
              <Typography variant={isMobile ? 'body2' : 'body1'}>
                <strong>Опыт работы:</strong> {currentUser.experience || 'Не указан'}
              </Typography>
            </CardContent>
          </Card>
        )}
      </Stack>
    </Container>
  );
};

export default ProfileStaff; 