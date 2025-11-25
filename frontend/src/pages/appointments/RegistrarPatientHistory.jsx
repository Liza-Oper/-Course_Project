import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Box, 
  Typography, 
  Card, 
  CardContent, 
  Grid, 
  Divider, 
  CircularProgress, 
  Paper,
  Tabs,
  Tab,
  Chip,
  Button,
  Alert,
  TableContainer,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import EventNoteIcon from '@mui/icons-material/EventNote';
import AssignmentIcon from '@mui/icons-material/Assignment';
import HistoryIcon from '@mui/icons-material/History';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import { useApp } from '../../context/AppContext';
import DocAndRegAppointmentService from '../../services/for_appointments/DoctorAndRegister';
import PatientAndDoctorAppointmentService from '../../services/for_appointments/PatientAndDoctor';

/**
 * Компонент для просмотра истории пациента регистратором
 */
const RegistrarPatientHistory = () => {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const theme = useTheme();
  const { addNotification } = useApp();
  
  // Состояния данных
  const [patient, setPatient] = useState(null);
  const [medicalRecord, setMedicalRecord] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Состояния UI
  const [currentTab, setCurrentTab] = useState(0);
  const [viewAppointmentDialog, setViewAppointmentDialog] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  
  // Загрузка данных
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Получаем информацию о пациенте
        const patientData = await DocAndRegAppointmentService.getPatientById(patientId);
        setPatient(patientData);
        
        // Получаем медкарту пациента
        try {
          const medicalRecordData = await PatientAndDoctorAppointmentService.getPatientMedicalHistory(patientId);
          setMedicalRecord(medicalRecordData);
        } catch (err) {
          if (err.response && err.response.status === 404) {
            setMedicalRecord(null); // Просто нет медкарты, это не критическая ошибка
          } else {
            throw err; // Другие ошибки — критические
          }
        }
        
        // Получаем записи пациента
        const appointmentsData = await DocAndRegAppointmentService.getPatientAppointments(patientId);
        setAppointments(Array.isArray(appointmentsData) 
          ? appointmentsData 
          : (appointmentsData?.results || []));
        
        setLoading(false);
      } catch (err) {
        console.error('Ошибка загрузки данных:', err);
        setError('Не удалось загрузить данные о пациенте');
        setLoading(false);
        addNotification('Не удалось загрузить данные о пациенте', 'error');
      }
    };
    
    fetchData();
  }, [patientId, addNotification]);
  
  // Обработчик изменения вкладки
  const handleTabChange = (event, newValue) => {
    setCurrentTab(newValue);
  };
  
  // Просмотр детальной информации о записи
  const handleViewAppointment = (appointment) => {
    setSelectedAppointment(appointment);
    setViewAppointmentDialog(true);
  };
  
  // Переход к созданию новой записи
  const handleCreateAppointment = () => {
    navigate('/appointment-schedule', { state: { selectedPatient: patient } });
  };
  
  // Получение статуса записи в текстовом виде
  const getAppointmentStatus = (status) => {
    switch (status) {
      case 'scheduled': return 'Запланирован';
      case 'confirmed': return 'Подтвержден';
      case 'completed': return 'Завершен';
      case 'cancelled': return 'Отменен';
      case 'pending': return 'Ожидает подтверждения';
      default: return status;
    }
  };
  
  // Получение цвета статуса записи
  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled': return 'primary';
      case 'confirmed': return 'success';
      case 'completed': return 'success';
      case 'cancelled': return 'error';
      case 'pending': return 'warning';
      default: return 'default';
    }
  };
  
  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="80vh">
        <CircularProgress />
      </Box>
    );
  }
  
  if (error) {
    return (
      <Box mt={3}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }
  
  if (!patient) {
    return (
      <Box mt={3}>
        <Alert severity="warning">Пациент не найден</Alert>
      </Box>
    );
  }
  
  // Сортировка записей на прием по дате (от новых к старым)
  const sortedAppointments = appointments && appointments.length 
    ? [...appointments].sort((a, b) => new Date(b.appointment_time) - new Date(a.appointment_time))
    : [];
  
  return (
    <Box sx={{ my: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">История пациента</Typography>
        <Box>
          <Button variant="outlined" onClick={() => navigate(-1)} sx={{ mr: 2 }}>Назад</Button>
          <Button 
            variant="contained" 
            color="primary" 
            startIcon={<CalendarTodayIcon />}
            onClick={handleCreateAppointment}
          >
            Записать на приём
          </Button>
        </Box>
      </Box>
      
      {/* Карточка пациента */}
      <Card sx={{ mb: 3, bgcolor: theme.palette.background.paper }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Карточка пациента
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <Typography variant="body1" gutterBottom>
                <strong>ФИО:</strong> {medicalRecord?.patient_data?.last_name} {medicalRecord?.patient_data?.first_name} {medicalRecord?.patient_data?.patronymic || ''}
              </Typography>
              <Typography variant="body1" gutterBottom>
                <strong>Дата рождения:</strong> {medicalRecord?.patient_data?.birth_date ? format(new Date(medicalRecord.patient_data.birth_date), 'dd.MM.yyyy', { locale: ru }) : '—'}
              </Typography>
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography variant="body1" gutterBottom>
                <strong>Телефон:</strong> {medicalRecord?.patient_data?.phone || '—'}
              </Typography>
              <Typography variant="body1" gutterBottom>
                <strong>Email:</strong> {medicalRecord?.patient_data?.email || '—'}
              </Typography>
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography variant="body1" gutterBottom>
                <strong>Адрес:</strong> {medicalRecord?.patient_data?.address || '—'}
              </Typography>
              <Typography variant="body1" gutterBottom>
                <strong>№Мед.карты:</strong> {medicalRecord?.record_id?.substring(0, 8) || '—'}
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
      
      {/* Вкладки */}
      <Box sx={{ mb: 3 }}>
        <Tabs value={currentTab} onChange={handleTabChange}>
          <Tab label="Записи на прием" icon={<CalendarTodayIcon />} iconPosition="start" />
          <Tab label="История посещений" icon={<HistoryIcon />} iconPosition="start" />
        </Tabs>
      </Box>
      
      {/* Содержимое вкладки "Записи на прием" */}
      {currentTab === 0 && (
        <Paper sx={{ p: 2 }}>
          {sortedAppointments.length === 0 ? (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography>Нет записей на прием</Typography>
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Дата и время</TableCell>
                    <TableCell>Врач</TableCell>
                    <TableCell>Специальность</TableCell>
                    <TableCell>Причина обращения</TableCell>
                    <TableCell>Статус</TableCell>
                    <TableCell>Действия</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {sortedAppointments.map((appointment) => (
                    <TableRow key={appointment.appointment_id}>
                      <TableCell>
                        {format(new Date(appointment.appointment_time), 'dd.MM.yyyy HH:mm', { locale: ru })}
                      </TableCell>
                      <TableCell>
                        {appointment.doctor_last_name} {appointment.doctor_first_name} {appointment.doctor_patronymic || ''}
                      </TableCell>
                      <TableCell>
                        {appointment.doctor_specialty || '—'}
                      </TableCell>
                      <TableCell>
                        {appointment.reason || '—'}
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={getAppointmentStatus(appointment.status)} 
                          color={getStatusColor(appointment.status)} 
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Button 
                          size="small" 
                          onClick={() => handleViewAppointment(appointment)}
                        >
                          Подробнее
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      )}
      
      {/* Содержимое вкладки "История посещений" */}
      {currentTab === 1 && (
        <Paper sx={{ p: 2 }}>
          {!medicalRecord || !medicalRecord.entries || medicalRecord.entries.length === 0 ? (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography>История посещений отсутствует</Typography>
            </Box>
          ) : (
            <Box>
              {medicalRecord.entries.sort((a, b) => new Date(b.visit_date) - new Date(a.visit_date)).map((entry) => (
                <Accordion key={entry.entry_id} sx={{ mb: 1 }}>
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Grid container spacing={1}>
                      <Grid item xs={12} sm={3}>
                        <Typography variant="subtitle1">
                          {format(new Date(entry.visit_date), 'dd.MM.yyyy', { locale: ru })}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <Typography variant="subtitle1">
                          {entry.doctor_name || '—'}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} sm={5}>
                        <Typography variant="subtitle1" color="text.secondary">
                          {entry.doctor_specialty || '—'}
                        </Typography>
                      </Grid>
                    </Grid>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Grid container spacing={2}>
                      {entry.diagnoses && entry.diagnoses.length > 0 && (
                        <Grid item xs={12}>
                          <Typography variant="subtitle1" gutterBottom>
                            <strong>Диагноз:</strong>
                          </Typography>
                          <Box sx={{ pl: 2 }}>
                            {entry.diagnoses.map((diagnosis, index) => (
                              <Typography key={index} variant="body1" gutterBottom>
                                {diagnosis.text}
                              </Typography>
                            ))}
                          </Box>
                        </Grid>
                      )}
                      
                      {entry.prescriptions && entry.prescriptions.length > 0 && (
                        <Grid item xs={12}>
                          <Typography variant="subtitle1" gutterBottom>
                            <strong>Назначения:</strong>
                          </Typography>
                          <Box sx={{ pl: 2 }}>
                            {entry.prescriptions.map((prescription, index) => (
                              <Typography key={index} variant="body1" gutterBottom>
                                {prescription.text}
                              </Typography>
                            ))}
                          </Box>
                        </Grid>
                      )}
                      
                      {entry.recommendations && entry.recommendations.length > 0 && (
                        <Grid item xs={12}>
                          <Typography variant="subtitle1" gutterBottom>
                            <strong>Рекомендации:</strong>
                          </Typography>
                          <Box sx={{ pl: 2 }}>
                            {entry.recommendations.map((recommendation, index) => (
                              <Typography key={index} variant="body1" gutterBottom>
                                {recommendation.text}
                              </Typography>
                            ))}
                          </Box>
                        </Grid>
                      )}
                      
                      {entry.notes && (
                        <Grid item xs={12}>
                          <Typography variant="subtitle1" gutterBottom>
                            <strong>Заметки:</strong>
                          </Typography>
                          <Box sx={{ pl: 2 }}>
                            <Typography variant="body1">{entry.notes}</Typography>
                          </Box>
                        </Grid>
                      )}
                    </Grid>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Box>
          )}
        </Paper>
      )}
      
      {/* Диалог просмотра записи */}
      <Dialog open={viewAppointmentDialog} onClose={() => setViewAppointmentDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Информация о записи</DialogTitle>
        <DialogContent>
          {selectedAppointment && (
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle1" gutterBottom>
                  <strong>Дата и время:</strong> {format(new Date(selectedAppointment.appointment_time), 'dd.MM.yyyy HH:mm', { locale: ru })}
                </Typography>
                <Typography variant="subtitle1" gutterBottom>
                  <strong>Пациент:</strong> {selectedAppointment.patient_last_name} {selectedAppointment.patient_first_name} {selectedAppointment.patient_patronymic || ''}
                </Typography>
                <Typography variant="subtitle1" gutterBottom>
                  <strong>Врач:</strong> {selectedAppointment.doctor_last_name} {selectedAppointment.doctor_first_name} {selectedAppointment.doctor_patronymic || ''}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle1" gutterBottom>
                  <strong>Специальность:</strong> {selectedAppointment.doctor_specialty || '—'}
                </Typography>
                <Typography variant="subtitle1" gutterBottom>
                  <strong>Тип приема:</strong> {selectedAppointment.appointment_type_name || '—'}
                </Typography>
                <Typography variant="subtitle1" gutterBottom>
                  <strong>Статус:</strong> <Chip label={getAppointmentStatus(selectedAppointment.status)} color={getStatusColor(selectedAppointment.status)} size="small" />
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <Divider sx={{ my: 1 }} />
                <Typography variant="subtitle1" gutterBottom>
                  <strong>Причина обращения:</strong>
                </Typography>
                <Typography variant="body1" paragraph>
                  {selectedAppointment.reason || '—'}
                </Typography>
              </Grid>
              {selectedAppointment.comment && (
                <Grid item xs={12}>
                  <Typography variant="subtitle1" gutterBottom>
                    <strong>Комментарий:</strong>
                  </Typography>
                  <Typography variant="body1" paragraph>
                    {selectedAppointment.comment}
                  </Typography>
                </Grid>
              )}
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewAppointmentDialog(false)}>Закрыть</Button>
          {selectedAppointment?.status === 'scheduled' && (
            <Button 
              variant="outlined" 
              color="primary" 
              onClick={() => navigate(`/appointments/edit/${selectedAppointment.appointment_id}`)}
            >
              Редактировать запись
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default RegistrarPatientHistory; 