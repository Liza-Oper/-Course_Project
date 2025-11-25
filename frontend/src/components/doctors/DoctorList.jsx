import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Box, 
  Container, 
  Typography, 
  Grid, 
  Card, 
  CardContent, 
  CardActions,
  Button, 
  CircularProgress,
  Alert,
  Divider,
  Modal
} from '@mui/material';
import AllAppointmentService from '../../services/for_appointments/All_Roles';
import RegistrarService from '../../services/for_appointments/Registrar';
import DoctorFilters from './DoctorFilters';

/**
 * Компонент для отображения списка врачей, сгруппированных по отделениям
 */
const DoctorList = () => {
  const [loading, setLoading] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('');
  const [departmentDescription, setDepartmentDescription] = useState('');
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const [openModal, setOpenModal] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState(null);
  const [doctorDetails, setDoctorDetails] = useState(null);
  const [doctorDetailsLoading, setDoctorDetailsLoading] = useState(false);
  const [doctorDetailsError, setDoctorDetailsError] = useState(null);
  const [doctorSchedule, setDoctorSchedule] = useState([]);
  const [doctorScheduleLoading, setDoctorScheduleLoading] = useState(false);
  const [doctorScheduleError, setDoctorScheduleError] = useState(null);
  
  const fetchDoctorSchedule = async (doctorId) => {
    setDoctorScheduleLoading(true);
    setDoctorScheduleError(null);
    try {
      // Используем новый эндпоинт для графиков работы
      const response = await AllAppointmentService.getDoctorWorkTime(doctorId);
      setDoctorSchedule(response.data);
    } catch (error) {
      setDoctorScheduleError('Ошибка при загрузке расписания');
    } finally {
      setDoctorScheduleLoading(false);
    }
  };
  
  // Обработчики обратного вызова от компонента фильтров
  const handleDepartmentChange = (departmentId) => {
    setSelectedDepartment(departmentId);
    // Не нужно получать описание департамента здесь,
    // так как это делается внутри DoctorFilters
  };
  
  const handleSpecializationChange = (specializationId) => {
    setSelectedSpecialization(specializationId);
  };
  
  const handleDoctorsLoaded = (doctorsData) => {
    setDoctors(doctorsData);
  };
  
  // Запись на прием к выбранному врачу
  const handleMakeAppointment = (doctorId) => {
    navigate(`/appointments/new?doctor=${doctorId}`);
  };
  
  // Отображение деталей врача
  const handleViewDoctorDetails = (doctorId) => {
    navigate(`/doctors/${doctorId}`);
  };
  
  const handleOpenDoctorModal = async (doctorId) => {
    setSelectedDoctorId(doctorId);
    setOpenModal(true);
    setDoctorDetailsLoading(true);
    setDoctorDetailsError(null);
    setDoctorSchedule([]);
    fetchDoctorSchedule(doctorId);
    try {
      const data = await AllAppointmentService.getDoctorById(doctorId);
      setDoctorDetails(data);
    } catch (error) {
      setDoctorDetailsError('Ошибка при загрузке информации о враче');
    } finally {
      setDoctorDetailsLoading(false);
    }
  };
  
  const handleCloseDoctorModal = () => {
    setOpenModal(false);
    setDoctorDetails(null);
    setSelectedDoctorId(null);
    setDoctorDetailsError(null);
  };
  
  if (loading) {
    return (
      <Container sx={{ py: 5, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="body1" sx={{ mt: 2 }}>
          Загрузка списка врачей...
        </Typography>
      </Container>
    );
  }
  
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Список врачей
      </Typography>
      
      {error && (
        <Alert severity="error" sx={{ mb: 4 }}>
          {error}
        </Alert>
      )}
      
      <DoctorFilters 
        onDepartmentChange={handleDepartmentChange}
        onSpecializationChange={handleSpecializationChange}
        onDoctorsLoaded={handleDoctorsLoaded}
        compact={false}
      />
      
      <Grid container spacing={3}>
        {doctors.length > 0 ? (
          doctors.map(doctor => (
            <Grid item key={doctor.doctor_id} xs={12} sm={6} md={4}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography variant="h6" component="div" gutterBottom>
                    {doctor.full_name}
                  </Typography>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    {doctor.specialization_name || 'Специальность не указана'}
                  </Typography>
                  <Divider sx={{ my: 1.5 }} />
                  <Typography variant="body2" component="div" gutterBottom>
                    <strong>Опыт работы:</strong> {doctor.experience_years} {doctor.experience_years >= 5 ? 'лет' : doctor.experience_years === 1 ? 'год' : 'года'}
                  </Typography>
                </CardContent>
                <CardActions sx={{ p: 2, pt: 0, justifyContent: 'space-between' }}>
                  <Button 
                    size="small" 
                    variant="outlined"
                    onClick={() => handleOpenDoctorModal(doctor.doctor_id)}
                  >
                    Подробнее
                  </Button>
                  <Button 
                    size="small" 
                    variant="contained"
                    onClick={() => handleMakeAppointment(doctor.user_id || doctor.doctor_id)}
                    disabled={!doctor.is_available}
                  >
                    Записаться
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))
        ) : (
          <Grid item xs={12}>
            <Typography align="center">
              {selectedSpecialization 
                ? 'По данной специализации нет врачей' 
                : 'В этом отделении нет врачей'}
            </Typography>
          </Grid>
        )}
      </Grid>
      
      <Modal
        open={openModal}
        onClose={handleCloseDoctorModal}
        aria-labelledby="doctor-detail-modal-title"
        aria-describedby="doctor-detail-modal-description"
      >
        <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: { xs: '95vw', md: 700 }, bgcolor: 'background.paper', boxShadow: 24, borderRadius: 2, p: 3, maxHeight: '90vh', overflowY: 'auto' }}>
          {doctorDetailsLoading ? (
            <Box sx={{ textAlign: 'center', py: 5 }}>
              <CircularProgress />
              <Typography sx={{ mt: 2 }}>Загрузка информации о враче...</Typography>
            </Box>
          ) : doctorDetailsError ? (
            <Alert severity="error">{doctorDetailsError}</Alert>
          ) : doctorDetails ? (
            <>
              <Typography id="doctor-detail-modal-title" variant="h5" gutterBottom>
                {doctorDetails.full_name}
              </Typography>
              <Typography variant="subtitle1" color="primary" gutterBottom>
                {doctorDetails.specialization_name || 'Специализация не указана'}
              </Typography>
              <Divider sx={{ my: 2 }} />
              <Typography variant="body2" gutterBottom>
                <strong>Опыт работы:</strong> {doctorDetails.experience_years} {doctorDetails.experience_years >= 5 ? 'лет' : doctorDetails.experience_years === 1 ? 'год' : 'года'}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Образование:</strong> {doctorDetails.education || 'Не указано'}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Биография:</strong> {doctorDetails.bio || 'Не указано'}
              </Typography>
              {doctorDetails.services && doctorDetails.services.length > 0 && (
                <>
                  <Typography variant="body2" sx={{ mt: 2 }}><strong>Оказываемые услуги:</strong></Typography>
                  <ul style={{ marginTop: 0 }}>
                    {doctorDetails.services.map((service, idx) => (
                      <li key={idx}><Typography variant="body2">{service}</Typography></li>
                    ))}
                  </ul>
                </>
              )}
              <Divider sx={{ my: 2 }} />
              <Typography variant="body2" gutterBottom>
                <strong>Email:</strong> {doctorDetails.user?.email || 'Не указан'}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Телефон:</strong> {doctorDetails.user?.phone || 'Не указан'}
              </Typography>
              
              <Box sx={{ mt: 3, display: 'flex', justifyContent: 'space-between' }}>
                <Button
                  variant="outlined"
                  onClick={handleCloseDoctorModal}
                >
                  Закрыть
                </Button>
                <Button
                  variant="contained"
                  onClick={() => {
                    handleCloseDoctorModal();
                    handleMakeAppointment(doctorDetails.user_id || doctorDetails.doctor_id);
                  }}
                  disabled={!doctorDetails.is_available}
                >
                  Записаться на прием
                </Button>
              </Box>
            </>
          ) : null}
        </Box>
      </Modal>
    </Container>
  );
};

export default DoctorList; 