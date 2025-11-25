import React, { useState, useEffect } from 'react';
import { 
  Container, Box, Typography, TextField, Button, Paper, Grid, FormControl, InputLabel, MenuItem, Select, CircularProgress, Alert, Stepper, Step, StepLabel, Card, CardContent, Divider, List, ListItem, ListItemIcon, ListItemText, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle 
} from '@mui/material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import PersonIcon from '@mui/icons-material/Person';
import InfoIcon from '@mui/icons-material/Info';
import ruLocale from 'date-fns/locale/ru';
import { format, addDays } from 'date-fns';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAppointment } from '../../context/AppointmentContext';
import AllAppointmentService from '../../services/for_appointments/All_Roles';
import PatientAndRegisterAppointmentService from '../../services/for_appointments/PatientAndRegister';
import DocAndRegAppointmentService from '../../services/for_appointments/DoctorAndRegister';
import DoctorFilters from '../../components/doctors/DoctorFilters';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
pdfMake.vfs = pdfFonts.vfs;
import '../../roboto/Robotothin.woff';

const steps = ['Выбор врача', 'Выбор даты', 'Выбор времени', 'Подтверждение'];

const getDoctorName = (doctor) => {
  if (doctor.full_name) return doctor.full_name;
  if (doctor.user && (doctor.user.last_name || doctor.user.first_name)) {
    return `${doctor.user.last_name || ''} ${doctor.user.first_name || ''} ${doctor.user.patronymic || ''}`.trim();
  }
  if (doctor.last_name || doctor.first_name) {
    return `${doctor.last_name || ''} ${doctor.first_name || ''} ${doctor.patronymic || ''}`.trim();
  }
  return 'Неизвестный врач';
};
const getDoctorId = (doctor) => doctor.doctor_id;
const getDoctorApiId = (doctor) => doctor.doctor_id || doctor.user_id || (doctor.user && doctor.user.id) || doctor.id || '';

export default function RegistrarAppointment() {
  const { createAppointment } = useAppointment();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const selectedPatient = location.state?.selectedPatient;

  const [activeStep, setActiveStep] = useState(0);
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [appointmentReason, setAppointmentReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [appointmentTypes, setAppointmentTypes] = useState([]);
  const [selectedAppointmentType, setSelectedAppointmentType] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('');

  // Если пациент не передан — показываем ошибку
  if (!selectedPatient) {
    return (
      <Container maxWidth="sm" sx={{ mt: 8 }}>
        <Alert severity="error">Пациент не выбран. Откройте запись на приём через список пациентов.</Alert>
        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Button variant="contained" onClick={() => navigate('/patient-list')}>К списку пациентов</Button>
        </Box>
      </Container>
    );
  }

  // Загрузка врачей
  useEffect(() => {
    if (selectedDepartment || selectedSpecialization) return;
    setLoading(true);
    AllAppointmentService.getDoctors().then(response => {
      if (response && response.results && Array.isArray(response.results)) {
        setDoctors(response.results);
      } else {
        setDoctors([]);
      }
    }).catch(() => setDoctors([])).finally(() => setLoading(false));
  }, [selectedDepartment, selectedSpecialization]);

  // Загрузка доступных слотов
  useEffect(() => {
    if (selectedDoctor && selectedDate) fetchAvailableSlots();
  }, [selectedDoctor, selectedDate]);

  useEffect(() => {
    AllAppointmentService.getAppointmentTypes().then(types => {
      if (Array.isArray(types)) setAppointmentTypes(types);
      else if (types && types.results) setAppointmentTypes(types.results);
      else setAppointmentTypes([]);
    });
  }, []);

  const fetchAvailableSlots = async () => {
    setLoading(true);
    setAvailableSlots([]);
    setError('');
    try {
      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      const doctorObj = doctors.find(doc => String(getDoctorId(doc)) === selectedDoctor);
      if (!doctorObj) {
        setError('Ошибка: не удалось найти информацию о выбранном враче');
        setLoading(false);
        return;
      }
      const apiDoctorId = getDoctorApiId(doctorObj);
      const response = await PatientAndRegisterAppointmentService.getAvailableSlots(apiDoctorId, formattedDate);
      if (response && response.results && Array.isArray(response.results)) {
        setAvailableSlots(response.results.map(slot => ({ ...slot, available: slot.available !== undefined ? slot.available : slot.is_available })));
      } else if (Array.isArray(response)) {
        setAvailableSlots(response.map(slot => ({ ...slot, available: slot.available !== undefined ? slot.available : slot.is_available, id: slot.id || `slot-${slot.time.replace(':', '-')}` })));
      } else {
        setAvailableSlots([]);
        setError('Получен неправильный формат данных от сервера. Пожалуйста, попробуйте позже или выберите другую дату.');
      }
    } catch (error) {
      setError('Не удалось загрузить доступные слоты.');
      setAvailableSlots([]);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => setActiveStep((prev) => prev + 1);
  const handleBack = () => setActiveStep((prev) => prev - 1);
  const handleDoctorSelect = (event) => {
    setSelectedDoctor(event.target.value);
    setSelectedDate(null);
    setSelectedSlot(null);
    setAvailableSlots([]);
  };
  const handleDateSelect = (date) => {
    setSelectedDate(date);
    setSelectedSlot(null);
  };
  const handleSlotSelect = (slot) => {
    setSelectedSlot(slot);
  };
  const handleReasonChange = (e) => {
    setAppointmentReason(e.target.value);
  };
  const handleConfirm = async () => {
    setLoading(true);
    setError('');
    try {
      if (!selectedDoctor) {
        setError('Не выбран врач');
        return;
      }
      const doctorObj = doctors.find(doc => String(getDoctorId(doc)) === selectedDoctor);
      const apiDoctorId = getDoctorApiId(doctorObj);
      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      let doctorWorkTimeId = null;
      try {
        const workTimesResponse = await DocAndRegAppointmentService.getDoctorWorkTime(apiDoctorId, { day_of_week: selectedDate.getDay() === 0 ? 6 : selectedDate.getDay() - 1 });
        if (workTimesResponse && workTimesResponse.length > 0) {
          doctorWorkTimeId = workTimesResponse[0].work_time_id;
        }
      } catch {}
      const dateTimeStr = `${format(selectedDate, 'yyyy-MM-dd')}T${selectedSlot.time}`;
      const appointmentData = selectedPatient.isUnregistered ? {
        unregistered_patient_id: selectedPatient.patient_id,
        doctor_id: selectedDoctor,
        appointment_time: dateTimeStr,
        reason: appointmentReason || 'Консультация',
        appointment_type: selectedAppointmentType,
        doctor_work_time_id: doctorWorkTimeId,
        appointment_source: 'offline',
        status: 'scheduled',
      } : {
        patient_id: selectedPatient.user_id,
        doctor_id: selectedDoctor,
        appointment_time: dateTimeStr,
        reason: appointmentReason || 'Консультация',
        appointment_type: selectedAppointmentType,
        doctor_work_time_id: doctorWorkTimeId
      };
      await createAppointment(appointmentData);
      setOpenDialog(true);
    } catch (error) {
      setError('Не удалось создать запись. Пожалуйста, попробуйте позже.');
    } finally {
      setLoading(false);
    }
  };
  const handleCloseDialog = () => {
    setOpenDialog(false);
    navigate('/appointments');
  };
  const shouldDisableDate = (date) => {
    const isDisabledBasic = date < addDays(new Date(), 1);
    if (isDisabledBasic) return true;
    if (!selectedDoctor) return false;
    const weekday = date.getDay();
    const isWorkingDay = weekday >= 1 && weekday <= 5;
    return !isWorkingDay;
  };
  const handleDepartmentChange = (departmentId) => {
    setSelectedDepartment(departmentId);
    setSelectedDoctor('');
  };
  const handleSpecializationChange = (specializationId) => {
    setSelectedSpecialization(specializationId);
    setSelectedDoctor('');
  };
  const handleDoctorsLoaded = (doctorsData) => {
    setDoctors(doctorsData);
  };

  const getStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" gutterBottom>Выберите врача</Typography>
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="subtitle1" gutterBottom>Фильтры</Typography>
              <DoctorFilters 
                onDepartmentChange={handleDepartmentChange}
                onSpecializationChange={handleSpecializationChange}
                onDoctorsLoaded={handleDoctorsLoaded}
                compact={true}
              />
            </Paper>
            {doctors.length > 0 ? (
              <FormControl fullWidth sx={{ mt: 2 }}>
                <InputLabel id="doctor-select-label">Врач</InputLabel>
                <Select
                  labelId="doctor-select-label"
                  id="doctor-select"
                  value={String(selectedDoctor || '')}
                  label="Врач"
                  onChange={handleDoctorSelect}
                >
                  {doctors.map((doctor, idx) => {
                    const doctorId = String(getDoctorId(doctor));
                    return (
                      <MenuItem 
                        key={doctorId || `doctor-${idx}`}
                        value={doctorId}
                      >
                        {selectedSpecialization
                          ? getDoctorName(doctor)
                          : `${getDoctorName(doctor)} - ${doctor.specialization_name || 'Врач'}`}
                      </MenuItem>
                    );
                  })}
                </Select>
              </FormControl>
            ) : (
              <Alert severity="info" sx={{ mt: 2 }}>
                {selectedDepartment 
                  ? selectedSpecialization 
                    ? 'По выбранной специализации нет доступных врачей' 
                    : 'В этом отделении нет доступных врачей'
                  : 'Пожалуйста, выберите отделение для просмотра доступных врачей'}
              </Alert>
            )}
          </Box>
        );
      case 1:
        return (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" gutterBottom>Выберите дату</Typography>
            <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ruLocale}>
              <DatePicker
                label="Дата приема"
                value={selectedDate}
                onChange={handleDateSelect}
                inputFormat="dd.MM.yyyy"
                minDate={addDays(new Date(), 1)}
                shouldDisableDate={shouldDisableDate}
                renderInput={(params) => (
                  <TextField {...params} margin="normal" fullWidth required />
                )}
              />
            </LocalizationProvider>
          </Box>
        );
      case 2:
        return (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" gutterBottom>Выберите время</Typography>
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                <CircularProgress />
              </Box>
            ) : error ? (
              <Alert severity={error.includes("врач не работает") ? "warning" : "error"} sx={{ mt: 2 }}>
                {error}
              </Alert>
            ) : availableSlots.length === 0 ? (
              <Alert severity="info" sx={{ mt: 2 }}>
                На выбранную дату нет доступных слотов. Пожалуйста, выберите другую дату.
              </Alert>
            ) : (
              <>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  <InfoIcon fontSize="small" sx={{ verticalAlign: 'middle', mr: 0.5 }} />
                  Время указано по местному часовому поясу поликлиники
                </Typography>
                <Grid container spacing={2} sx={{ mt: 1 }}>
                  {Array.isArray(availableSlots) && availableSlots.map((slot) => {
                    const isSlotAvailable = slot.available !== undefined ? slot.available : (slot.is_available !== undefined ? slot.is_available : true);
                    const displayTime = slot.time.slice(0, 5);
                    return (
                      <Grid item xs={6} sm={4} md={3} key={slot.id || `time-${slot.time}`}>
                        <Button
                          variant={selectedSlot && selectedSlot.time === slot.time ? "contained" : "outlined"}
                          color="primary"
                          fullWidth
                          onClick={() => handleSlotSelect(slot)}
                          disabled={!isSlotAvailable}
                          sx={{ bgcolor: !isSlotAvailable ? 'rgba(0,0,0,0.05)' : undefined, '&:hover': { bgcolor: !isSlotAvailable ? 'rgba(0,0,0,0.05)' : undefined } }}
                        >
                          {displayTime}
                        </Button>
                      </Grid>
                    );
                  })}
                </Grid>
              </>
            )}
          </Box>
        );
      case 3:
        return (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" gutterBottom>Подтвердите запись</Typography>
            <Card variant="outlined" sx={{ mb: 3 }}>
              <CardContent>
                <List>
                  <ListItem>
                    <ListItemIcon><PersonIcon /></ListItemIcon>
                    <ListItemText 
                      primary="Пациент" 
                      secondary={`${selectedPatient.last_name} ${selectedPatient.first_name} ${selectedPatient.patronymic || ''}`} 
                    />
                  </ListItem>
                  <Divider />
                  <ListItem>
                    <ListItemIcon><PersonIcon /></ListItemIcon>
                    <ListItemText 
                      primary="Врач" 
                      secondary={selectedDoctor ? (() => { const doctor = doctors.find(d => String(getDoctorId(d)) === String(selectedDoctor)); return doctor ? getDoctorName(doctor) : 'Не выбран'; })() : 'Не выбран'} 
                    />
                  </ListItem>
                  <Divider />
                  <ListItem>
                    <ListItemIcon><CalendarMonthIcon /></ListItemIcon>
                    <ListItemText 
                      primary="Дата" 
                      secondary={selectedDate ? format(selectedDate, 'dd.MM.yyyy', { locale: ruLocale }) : 'Не выбрана'} 
                    />
                  </ListItem>
                  <Divider />
                  <ListItem>
                    <ListItemIcon><AccessTimeIcon /></ListItemIcon>
                    <ListItemText 
                      primary="Время" 
                      secondary={selectedSlot ? selectedSlot.time.slice(0, 5) : 'Не выбрано'} 
                    />
                  </ListItem>
                </List>
              </CardContent>
            </Card>
            <Typography variant="subtitle1" gutterBottom>Тип приёма</Typography>
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel id="appointment-type-select-label">Тип приёма</InputLabel>
              <Select
                labelId="appointment-type-select-label"
                id="appointment-type-select"
                value={selectedAppointmentType}
                label="Тип приёма"
                onChange={e => setSelectedAppointmentType(e.target.value)}
                required
              >
                {appointmentTypes.map(type => (
                  <MenuItem key={type.id} value={type.id}>
                    {type.name} ({type.duration_minutes} мин.)
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Typography variant="subtitle1" gutterBottom>Причина обращения</Typography>
            <TextField
              label="Опишите причину посещения врача"
              multiline
              rows={4}
              fullWidth
              value={appointmentReason}
              onChange={handleReasonChange}
              sx={{ mb: 2 }}
            />
          </Box>
        );
      default:
        return 'Неизвестный шаг';
    }
  };

  // Получить данные для PDF
  const getAppointmentPdfData = () => {
    const doctorObj = doctors.find(d => String(getDoctorId(d)) === String(selectedDoctor));
    const doctorName = doctorObj ? getDoctorName(doctorObj) : '';
    const department = doctorObj?.department_name || doctorObj?.department?.name || '';
    const specialization = doctorObj?.specialization_name || doctorObj?.specialization?.name || '';
    const registrarName = (currentUser?.last_name || '') + ' ' + (currentUser?.first_name || '') + (currentUser?.patronymic ? ' ' + currentUser.patronymic : '');
    const data = [
      ['Пациент', `${selectedPatient.last_name} ${selectedPatient.first_name} ${selectedPatient.patronymic || ''}`],
      ['Дата рождения', selectedPatient.birth_date ? format(new Date(selectedPatient.birth_date), 'dd.MM.yyyy') : ''],
      ['Пол', selectedPatient.gender === 'male' ? 'Мужской' : selectedPatient.gender === 'female' ? 'Женский' : ''],
      ['Телефон', selectedPatient.phone || ''],
      ['Врач', doctorName],
      ['Департамент', department],
      ['Специальность', specialization],
      ['Тип приёма', appointmentTypes.find(t => t.id === selectedAppointmentType)?.name || ''],
      ['Причина приёма', appointmentReason],
      ['Дата приёма', selectedDate ? format(selectedDate, 'dd.MM.yyyy') : ''],
      ['Время приёма', selectedSlot ? selectedSlot.time.slice(0, 5) : ''],
    ];
    return data;
  };

  const handleSavePdf = () => {
    const data = getAppointmentPdfData();
    const registrarName = (currentUser?.last_name || '') + ' ' + (currentUser?.first_name || '') + (currentUser?.patronymic ? ' ' + currentUser.patronymic : '');
    const body = [
      [
        { text: 'Поле', style: 'tableHeader', alignment: 'center', fillColor: '#1565c0', color: 'white', margin: [0, 4, 0, 4] },
        { text: 'Значение', style: 'tableHeader', alignment: 'center', fillColor: '#1565c0', color: 'white', margin: [0, 4, 0, 4] }
      ],
      ...data.map((row, idx) => [
        {
          text: row[0],
          alignment: 'left',
          bold: idx === 0 || idx === 4, // ФИО пациента и врача выделяем жирным
          fillColor: idx % 2 === 0 ? '#e3f2fd' : '#ffffff',
          margin: [0, 4, 0, 4]
        },
        {
          text: row[1],
          alignment: 'left',
          bold: idx === 0 || idx === 4,
          fillColor: idx % 2 === 0 ? '#e3f2fd' : '#ffffff',
          margin: [0, 4, 0, 4]
        }
      ])
    ];
    const docDefinition = {
      content: [
        { text: 'Детали записи на приём', style: 'header', margin: [0, 0, 0, 12], alignment: 'center', color: '#1565c0' },
        {
          table: {
            headerRows: 1,
            widths: ['35%', '65%'],
            body: body
          },
          layout: {
            fillColor: function (rowIndex, node, columnIndex) {
              if (rowIndex === 0) return '#1565c0'; // Заголовок
              return (rowIndex % 2 === 1) ? '#e3f2fd' : '#ffffff';
            },
            hLineWidth: function () { return 1; },
            vLineWidth: function () { return 1; },
            hLineColor: function () { return '#90caf9'; },
            vLineColor: function () { return '#90caf9'; },
            paddingLeft: function () { return 8; },
            paddingRight: function () { return 8; },
            paddingTop: function () { return 6; },
            paddingBottom: function () { return 6; }
          }
        },
        {
          columns: [
            { width: '*', text: '' },
            {
              width: 'auto',
              stack: [
                { text: 'Регистратор ____________________________', margin: [0, 30, 0, 0], fontSize: 13 },
                { text: registrarName, alignment: 'center', italics: true, margin: [0, 4, 0, 0], fontSize: 12 }
              ]
            }
          ]
        }
      ],
      styles: {
        header: {
          fontSize: 18,
          bold: true
        },
        tableHeader: {
          bold: true,
          fontSize: 14,
          color: 'white',
          alignment: 'center',
          fillColor: '#1565c0'
        }
      },
      defaultStyle: {
        font: 'Roboto',
        fontSize: 12
      }
    };
    pdfMake.createPdf(docDefinition).download('appointment.pdf');
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 8 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h4" component="h1" gutterBottom align="center">
          Запись на прием (регистратор)
        </Typography>
        <Stepper activeStep={activeStep} sx={{ pt: 3, pb: 5 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
        {getStepContent(activeStep)}
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>
        )}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
          <Button 
            disabled={activeStep === 0 || loading} 
            onClick={handleBack}
            variant="outlined"
          >
            Назад
          </Button>
          {activeStep === steps.length - 1 ? (
            <Button
              variant="contained"
              onClick={handleConfirm}
              disabled={!selectedDoctor || !selectedDate || !selectedSlot || loading}
            >
              {loading ? <CircularProgress size={24} /> : 'Подтвердить запись'}
            </Button>
          ) : (
            <Button 
              variant="contained" 
              onClick={handleNext}
              disabled={
                (activeStep === 0 && !selectedDoctor) ||
                (activeStep === 1 && !selectedDate) ||
                (activeStep === 2 && !selectedSlot) ||
                loading
              }
            >
              Далее
            </Button>
          )}
        </Box>
      </Paper>
      <Dialog open={openDialog} onClose={handleCloseDialog} aria-labelledby="alert-dialog-title" aria-describedby="alert-dialog-description">
        <DialogTitle id="alert-dialog-title">Запись успешно создана</DialogTitle>
        <DialogContent>
          <DialogContentText id="alert-dialog-description">
            Запись на прием успешно создана! Вы можете просмотреть детали записи в разделе "Записи на прием".
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleSavePdf} color="secondary">
            Сохранить в PDF
          </Button>
          <Button onClick={handleCloseDialog} color="primary" autoFocus>
            Перейти к записям
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
} 