import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Box, 
  Container, 
  Typography, 
  Paper, 
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  Divider,
  CircularProgress,
  Alert,
  List,
  ListItem,
  ListItemText,
  ListItemIcon
} from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import WorkIcon from '@mui/icons-material/Work';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import AllAppointmentService from '../../services/for_appointments/All_Roles';
import RatingDisplay from './RatingDisplay';

/**
 * Компонент для отображения детальной информации о враче
 */
const DoctorDetail = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    const fetchDoctorDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const doctorData = await AllAppointmentService.getDoctorById(doctorId);
        console.log('Загруженная информация о враче:', doctorData);
        setDoctor(doctorData);
      } catch (error) {
        console.error('Ошибка при загрузке информации о враче:', error);
        setError(`Не удалось загрузить информацию о враче: ${error.message || 'Неизвестная ошибка'}`);
      } finally {
        setLoading(false);
      }
    };
    
    if (doctorId) {
      fetchDoctorDetails();
    }
  }, [doctorId]);
  
  const handleMakeAppointment = () => {
    navigate(`/appointments/new?doctor=${doctor.user_id || doctor.doctor_id}`);
  };
  
  const handleBack = () => {
    navigate(-1); // Возврат на предыдущую страницу
  };
  
  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 5, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="body1" sx={{ mt: 2 }}>
          Загрузка информации о враче...
        </Typography>
      </Container>
    );
  }
  
  if (error) {
    return (
      <Container maxWidth="md" sx={{ py: 5 }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
        <Button variant="outlined" onClick={handleBack}>
          Вернуться назад
        </Button>
      </Container>
    );
  }
  
  if (!doctor) {
    return (
      <Container maxWidth="md" sx={{ py: 5 }}>
        <Alert severity="warning" sx={{ mb: 3 }}>
          Информация о враче не найдена. Возможно, врач был удален или у вас нет доступа к этой информации.
        </Alert>
        <Button variant="outlined" onClick={handleBack}>
          Вернуться назад
        </Button>
      </Container>
    );
  }
  
  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Button 
        variant="outlined" 
        sx={{ mb: 3 }} 
        onClick={handleBack}
      >
        Вернуться к списку врачей
      </Button>
      
      <Paper sx={{ p: 4, mb: 4 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Typography variant="h4" component="h1" gutterBottom>
              {doctor.full_name}
            </Typography>
            
            <Typography variant="h6" color="primary" gutterBottom>
              {doctor.specialization_name || 
                'Специализация не указана'}
            </Typography>
            
            <Box sx={{ mt: 2, mb: 3 }}>
              <Chip 
                icon={<LocalHospitalIcon />} 
                label={doctor.department_name || 
                  (doctor.department && doctor.department.name) || 
                  'Отделение не указано'} 
                variant="outlined" 
                color="primary" 
                sx={{ mr: 1, mb: 1 }}
              />
              <Chip 
                icon={<WorkIcon />} 
                label={`Опыт работы: ${doctor.experience_years} лет`} 
                variant="outlined" 
                sx={{ mr: 1, mb: 1 }}
              />
            </Box>
          </Grid>
          
          <Grid item xs={12} md={4} sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
            <Button 
              variant="contained" 
              size="large" 
              startIcon={<CalendarMonthIcon />}
              onClick={handleMakeAppointment}
              disabled={!doctor.is_available}
              sx={{ mt: { xs: 0, md: 2 } }}
            >
              Записаться на прием
            </Button>
          </Grid>
        </Grid>
        
        <Divider sx={{ my: 3 }} />
        
        <Grid container spacing={4}>
          <Grid item xs={12} md={7}>
            <Typography variant="h6" gutterBottom>
              О враче
            </Typography>
            
            <Typography variant="body1" paragraph>
              {doctor.bio || 'Информация о враче не предоставлена.'}
            </Typography>
            
            {doctor.education && (
              <>
                <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
                  Образование
                </Typography>
                <Typography variant="body1" paragraph>
                  {doctor.education}
                </Typography>
              </>
            )}
            
            {doctor.services && doctor.services.length > 0 && (
              <>
                <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
                  Оказываемые услуги
                </Typography>
                <List>
                  {doctor.services.map((service, index) => (
                    <ListItem key={index} disableGutters disablePadding sx={{ py: 0.5 }}>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        <LocalHospitalIcon color="primary" fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary={service} />
                    </ListItem>
                  ))}
                </List>
              </>
            )}
          </Grid>
          
          <Grid item xs={12} md={5}>
            <Card elevation={2}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Контактная информация
                </Typography>
                
                <List>
                  {doctor.email && (
                    <ListItem disableGutters>
                      <ListItemIcon>
                        <EmailIcon />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Email"
                        secondary={doctor.email}
                      />
                    </ListItem>
                  )}
                  
                  {doctor.phone && (
                    <ListItem disableGutters>
                      <ListItemIcon>
                        <PhoneIcon />
                      </ListItemIcon>
                      <ListItemText 
                        primary="Телефон"
                        secondary={doctor.phone}
                      />
                    </ListItem>
                  )}
                </List>
                
                <Divider sx={{ my: 2 }} />
                
                <Typography variant="h6" gutterBottom>
                  Рабочее время
                </Typography>
                
                <Typography variant="body2" color="text.secondary">
                  {doctor.schedule || 'Информация о рабочем времени не предоставлена.'}
                </Typography>
              </CardContent>
              
              <CardActions sx={{ justifyContent: 'center', pb: 2 }}>
                <Button 
                  variant="outlined" 
                  onClick={handleMakeAppointment}
                  disabled={!doctor.is_available}
                  startIcon={<CalendarMonthIcon />}
                >
                  Записаться на прием
                </Button>
              </CardActions>
            </Card>
          </Grid>
        </Grid>
      </Paper>
    </Container>
  );
};

export default DoctorDetail; 