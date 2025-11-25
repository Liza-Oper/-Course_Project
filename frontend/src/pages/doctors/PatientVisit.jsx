import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Box, 
  Typography, 
  Card, 
  CardContent, 
  Grid, 
  TextField, 
  Button, 
  Divider, 
  List, 
  ListItem, 
  ListItemText, 
  FormControl, 
  InputLabel, 
  Select, 
  MenuItem, 
  CircularProgress, 
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  IconButton
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import CloseIcon from '@mui/icons-material/Close';
import HistoryIcon from '@mui/icons-material/History';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import DocAndRegAppointmentService from '../../services/for_appointments/DoctorAndRegister';
import DoctorAppointmentService from '../../services/for_appointments/Doctor';
import AllAppointmentService from '../../services/for_appointments/All_Roles';

import labResultsService from '../../services/labResultsService';
import Chip from '@mui/material/Chip';

const PatientVisit = () => {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const theme = useTheme();
  const { addNotification } = useApp();
  const { currentUser } = useAuth();
  
  // Состояния данных
  const [appointment, setAppointment] = useState(null);
  const [patient, setPatient] = useState(null);
  const [medicalRecord, setMedicalRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [testTypes, setTestTypes] = useState([]);
  const [currentEntry, setCurrentEntry] = useState(null);
  
  // Состояния для формы
  const [diagnosis, setDiagnosis] = useState('');
  const [prescription, setPrescription] = useState('');
  const [recommendation, setRecommendation] = useState('');
  const [notes, setNotes] = useState('');
  
  // Состояния для диалога направления на анализы
  const [referralDialog, setReferralDialog] = useState(false);
  const [selectedTestTypes, setSelectedTestTypes] = useState([]);
  const [referralComment, setReferralComment] = useState('');
  
  // Состояние ошибки
  const [error, setError] = useState(null);
  
  // 1. Добавляю состояния для диалога подробностей визита
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedVisitEntry, setSelectedVisitEntry] = useState(null);
  
  // Загрузка данных
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Получаем информацию о приеме
        const appointmentData = await AllAppointmentService.getAppointmentById(appointmentId);
        setAppointment(appointmentData);
        
        // Получаем информацию о пациенте
        setPatient(appointmentData.patient_details);
        
        // Получаем медкарту пациента
        let medicalRecordData = null;
        try {
          medicalRecordData = await DocAndRegAppointmentService.getPatientMedicalRecord(appointmentData.patient);
          setMedicalRecord(medicalRecordData);
        } catch (err) {
          if (err.response && err.response.status === 404) {
            setMedicalRecord(null); // Просто нет медкарты, это не критическая ошибка
          } else {
            throw err; // Другие ошибки — критические
          }
        }
        
        // Остальной код только если медкарта есть
        if (medicalRecordData) {
          // Получаем типы анализов
          const testTypesData = await labResultsService.getLabTestTypes();
          setTestTypes(testTypesData.results || []);
          
          // Проверяем, есть ли уже запись в медкарте для текущего приема
          const existingEntry = medicalRecordData?.entries?.find(
            entry => entry.appointment === appointmentData.appointment_id
          );
          
          if (existingEntry) {
            setCurrentEntry(existingEntry);
            // Заполняем форму существующими данными, если они есть
            setNotes(existingEntry.notes || '');
          }
        }
        
        setLoading(false);
      } catch (err) {
        console.error('Ошибка загрузки данных:', err);
        setError('Не удалось загрузить данные о приеме');
        setLoading(false);
        addNotification('Не удалось загрузить данные о приеме', 'error');
      }
    };
    
    fetchData();
  }, [appointmentId, addNotification]);
  
  // Создание или обновление записи в медкарте
  const saveEntry = async () => {
    try {
      let entryId;
      
      if (!currentEntry) {
        // Создаем новую запись в медкарте
        const entryData = {
          appointment: appointment.appointment_id,
          visit_date: new Date(),
          notes: notes
        };
        
        const newEntry = await DocAndRegAppointmentService.createMedicalRecordEntry(
          medicalRecord.record_id,
          entryData
        );
        
        setCurrentEntry(newEntry);
        entryId = newEntry.entry_id;
      } else {
        // Обновляем существующую запись
        const updatedEntry = await DoctorAppointmentService.updateMedicalRecordEntry(
          currentEntry.entry_id,
          { notes: notes }
        );
        
        setCurrentEntry(updatedEntry);
        entryId = currentEntry.entry_id;
      }
      
      // Если есть диагноз, добавляем его
      if (diagnosis.trim()) {
        await DoctorAppointmentService.createDiagnosis(entryId, { text: diagnosis });
      }
      
      // Если есть назначение, добавляем его
      if (prescription.trim()) {
        await DoctorAppointmentService.createPrescription(entryId, { text: prescription });
      }
      
      // Если есть рекомендация, добавляем ее
      if (recommendation.trim()) {
        await DoctorAppointmentService.createRecommendation(entryId, { text: recommendation });
      }
      
      // Очищаем форму
      setDiagnosis('');
      setPrescription('');
      setRecommendation('');
      setNotes('');
      
      // Обновляем медкарту пациента
      const updatedMedicalRecord = await DocAndRegAppointmentService.getPatientMedicalRecord(patient.user_id);
      setMedicalRecord(updatedMedicalRecord);
      
      // Находим обновленную запись
      const updatedEntry = updatedMedicalRecord.entries.find(entry => entry.entry_id === entryId);
      setCurrentEntry(updatedEntry);
      
      addNotification('Данные успешно сохранены', 'success');
    } catch (err) {
      console.error('Ошибка сохранения данных:', err);
      addNotification('Не удалось сохранить данные', 'error');
    }
  };
  
  // Завершение приема пациента
  const completeVisit = async () => {
    try {
      // Сначала сохраняем данные
      await saveEntry();
      
      // Завершаем прием
      await DoctorAppointmentService.completeAppointment(appointmentId);
      
      addNotification('Прием успешно завершен', 'success');
      
      // Переходим к списку приемов
      setTimeout(() => {
        navigate('/appointments');
      }, 1500);
    } catch (err) {
      console.error('Ошибка завершения приема:', err);
      addNotification('Не удалось завершить прием', 'error');
    }
  };
  
  // Обработчики для диалога направления на анализы
  const handleReferralDialogOpen = () => {
    setReferralDialog(true);
  };
  
  const handleReferralDialogClose = () => {
    setReferralDialog(false);
    setSelectedTestTypes([]);
    setReferralComment('');
  };
  
  const handleCreateReferral = async () => {
    if (!selectedTestTypes.length) {
      addNotification('Выберите хотя бы один тип анализа', 'warning');
      return;
    }

    try {
      let entryId = currentEntry?.entry_id;
      let entryObj = currentEntry;

      // Если нет текущей записи, создаем ее и используем результат
      if (!currentEntry) {
        const entryData = {
          appointment: appointment.appointment_id,
          visit_date: new Date(),
          notes: notes
        };
        const newEntry = await DocAndRegAppointmentService.createMedicalRecordEntry(
          medicalRecord.record_id,
          entryData
        );
        setCurrentEntry(newEntry);
        entryId = newEntry.entry_id;
        entryObj = newEntry;
      }

      // Для каждого выбранного анализа отправляем отдельный запрос
      await Promise.all(
        selectedTestTypes.map(testTypeId =>
          DoctorAppointmentService.createTestReferral(
            entryId,
            {
              test_type: testTypeId,
              comment: referralComment
            }
          )
        )
      );

      handleReferralDialogClose();

      // Обновляем медкарту пациента
      const updatedMedicalRecord = await DocAndRegAppointmentService.getPatientMedicalRecord(patient.user_id);
      setMedicalRecord(updatedMedicalRecord);

      // Находим обновленную запись
      const updatedEntry = updatedMedicalRecord.entries.find(
        entry => entry.entry_id === entryId
      );
      setCurrentEntry(updatedEntry);

      addNotification('Направления на анализы созданы', 'success');
    } catch (err) {
      console.error('Ошибка создания направления:', err);
      addNotification('Не удалось создать направления на анализы', 'error');
    }
  };
  
  // Функция для создания первой записи в медкарте
  const createFirstEntry = async () => {
    try {
      if (!medicalRecord) {
        addNotification('Медицинская карта не найдена', 'error');
        return;
      }
      const entryData = {
        appointment: appointment.appointment_id,
        visit_date: new Date(),
        notes: notes
      };
      const newEntry = await DocAndRegAppointmentService.createMedicalRecordEntry(
        medicalRecord.record_id,
        entryData
      );
      setCurrentEntry(newEntry);
      // Обновляем медкарту пациента
      const updatedMedicalRecord = await DocAndRegAppointmentService.getPatientMedicalRecord(patient.user_id || appointment.patient);
      setMedicalRecord(updatedMedicalRecord);
      addNotification('Первая запись успешно создана', 'success');
    } catch (err) {
      console.error('Ошибка создания первой записи:', err);
      addNotification('Не удалось создать первую запись', 'error');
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
  
  if (!appointment || !patient) {
    return (
      <Box mt={3}>
        <Alert severity="warning">Данные о приеме не найдены</Alert>
      </Box>
    );
  }
  
  return (
    <Box my={3}>
      <Typography variant="h4" gutterBottom>
        Прием пациента
      </Typography>
      
      {/* Карточка пациента */}
      <Card sx={{ mb: 3, bgcolor: theme.palette.background.paper }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Карточка пациента
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <Typography variant="body1">
                <strong>ФИО:</strong> {patient.last_name} {patient.first_name} {patient.patronymic || ''}
              </Typography>
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography variant="body1">
                <strong>Дата рождения:</strong> {patient.birth_date ? 
                  format(new Date(patient.birth_date), 'dd.MM.yyyy', { locale: ru }) : 'Не указана'}
              </Typography>
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography variant="body1">
                <strong>Номер карты:</strong> {medicalRecord?.record_id?.substring(0, 8) || 'Не назначен'}
              </Typography>
            </Grid>
          </Grid>
          {/* Кнопка создания медкарты, если её нет */}
          {!medicalRecord && (
            <Button
              variant="contained"
              color="primary"
              sx={{ mt: 2 }}
              onClick={async () => {
                if (!patient) {
                  addNotification('Пациент не найден', 'error');
                  return;
                }
                try {
                  const newRecord = await DocAndRegAppointmentService.createMedicalRecord({
                    patient: patient.user_id || appointment.patient
                  });
                  setMedicalRecord(newRecord);
                  addNotification('Медицинская карта успешно создана', 'success');
                } catch (err) {
                  console.error('Ошибка создания медкарты:', err);
                  addNotification('Не удалось создать медицинскую карту', 'error');
                }
              }}
            >
              Создать медицинскую карту
            </Button>
          )}
          {medicalRecord && (
            <Button
              variant="outlined"
              color="primary"
              startIcon={<HistoryIcon />}
              sx={{ mt: 2 }}
              onClick={() => navigate(`/patient-medical-history/${patient.user_id}`)}
            >
              Полная история болезни
            </Button>
          )}
        </CardContent>
      </Card>
      
      {/* История предыдущих визитов */}
      <Paper sx={{ mb: 3, p: 2 }}>
        <Typography variant="h6" gutterBottom>
          История предыдущих визитов
        </Typography>
        {!medicalRecord ? (
          <Typography variant="body2" color="textSecondary">
            У пациента нет медицинской карты
          </Typography>
        ) : medicalRecord.entries && medicalRecord.entries.length > 0 ? (
          <List>
            {medicalRecord.entries
              .filter(entry => entry.appointment !== appointment.appointment_id)
              .sort((a, b) => new Date(b.visit_date) - new Date(a.visit_date))
              .map(entry => (
                <React.Fragment key={entry.entry_id}>
                  <ListItem alignItems="center" secondaryAction={
                    <Button 
                      variant="outlined" 
                      size="small" 
                      onClick={() => { setSelectedVisitEntry(entry); setDetailsDialogOpen(true); }}
                    >
                      Посмотреть
                    </Button>
                  }>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Typography variant="subtitle1">
                            {format(new Date(entry.visit_date), 'dd.MM.yyyy', { locale: ru })}
                          </Typography>
                          {entry.diagnoses && entry.diagnoses.length > 0 && (
                            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                              {entry.diagnoses[0].text}
                            </Typography>
                          )}
                        </Box>
                      }
                    />
                  </ListItem>
                  <Divider />
                </React.Fragment>
              ))}
          </List>
        ) : (
          <>
            <Typography variant="body2" color="textSecondary">
              У пациента нет предыдущих визитов
            </Typography>
            {medicalRecord && (
              <Button
                variant="contained"
                color="primary"
                sx={{ mt: 2 }}
                onClick={createFirstEntry}
              >
                Создать первую запись
              </Button>
            )}
          </>
        )}
      </Paper>
      
      {/* Форма для записи приема */}
      <Paper sx={{ mb: 3, p: 2 }}>
        <Typography variant="h6" gutterBottom>
          Новая запись
        </Typography>
        
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <TextField
              label="Диагноз"
              multiline
              rows={2}
              fullWidth
              variant="outlined"
              value={diagnosis}
              onChange={e => setDiagnosis(e.target.value)}
              margin="normal"
              required
            />
          </Grid>
          
          <Grid item xs={12}>
            <TextField
              label="Назначение лечения"
              multiline
              rows={3}
              fullWidth
              variant="outlined"
              value={prescription}
              onChange={e => setPrescription(e.target.value)}
              margin="normal"
              required
            />
          </Grid>
          
          <Grid item xs={12}>
            <TextField
              label="Рекомендации"
              multiline
              rows={3}
              fullWidth
              variant="outlined"
              value={recommendation}
              onChange={e => setRecommendation(e.target.value)}
              margin="normal"
              required
            />
          </Grid>
          
          <Grid item xs={12}>
            <TextField
              label="Дополнительные заметки"
              multiline
              rows={2}
              fullWidth
              variant="outlined"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              margin="normal"
            />
          </Grid>
          
          <Grid item xs={12} sx={{ mt: 2, display: 'flex', justifyContent: 'space-between' }}>
            <Button 
              variant="contained" 
              color="primary" 
              onClick={handleReferralDialogOpen}
            >
              Направить на анализы
            </Button>
            
            <Box>
              <Button 
                variant="outlined" 
                color="primary" 
                onClick={saveEntry}
                sx={{ mr: 2 }}
              >
                Сохранить
              </Button>
              
              <Button 
                variant="contained" 
                color="success" 
                onClick={completeVisit}
              >
                Завершить прием
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>
      
      {/* Диалог направления на анализы */}
      <Dialog open={referralDialog} onClose={handleReferralDialogClose} maxWidth="sm" fullWidth>
        <DialogTitle>
          Направление на анализы
          <IconButton
            aria-label="close"
            onClick={handleReferralDialogClose}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        
        <DialogContent>
          <Box mt={1}>
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel id="test-type-label">Типы анализов</InputLabel>
              <Select
                labelId="test-type-label"
                multiple
                value={selectedTestTypes}
                onChange={e => setSelectedTestTypes(e.target.value)}
                label="Типы анализов"
                required
                renderValue={(selected) =>
                  testTypes
                    .filter(type => selected.includes(type.id))
                    .map(type => type.name)
                    .join(', ')
                }
              >
                {testTypes.map(type => (
                  <MenuItem key={type.id} value={type.id}>
                    {type.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {/* Список выбранных анализов в виде Chip */}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
              {selectedTestTypes.map(typeId => {
                const type = testTypes.find(t => t.id === typeId);
                return type ? (
                  <Chip
                    key={typeId}
                    label={type.name}
                    onDelete={() => setSelectedTestTypes(selectedTestTypes.filter(id => id !== typeId))}
                    color="primary"
                    variant="outlined"
                  />
                ) : null;
              })}
            </Box>
            <TextField
              label="Комментарий к направлению"
              multiline
              rows={3}
              fullWidth
              variant="outlined"
              value={referralComment}
              onChange={e => setReferralComment(e.target.value)}
            />
          </Box>
        </DialogContent>
        
        <DialogActions>
          <Button onClick={handleReferralDialogClose} color="primary">
            Отмена
          </Button>
          <Button onClick={handleCreateReferral} color="primary" variant="contained">
            Отправить
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Диалог подробностей визита */}
      <Dialog open={detailsDialogOpen} onClose={() => setDetailsDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Детали визита</DialogTitle>
        <DialogContent dividers>
          {selectedVisitEntry && (
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Дата визита: {format(new Date(selectedVisitEntry.visit_date), 'dd.MM.yyyy', { locale: ru })}
              </Typography>
              {selectedVisitEntry.doctor && (
                <Typography variant="body2" gutterBottom>
                  Врач: {selectedVisitEntry.doctor.last_name} {selectedVisitEntry.doctor.first_name}
                </Typography>
              )}
              {selectedVisitEntry.diagnoses && selectedVisitEntry.diagnoses.length > 0 && (
                <Typography variant="body2" gutterBottom>
                  <strong>Диагноз:</strong> {selectedVisitEntry.diagnoses[0].text}
                </Typography>
              )}
              {selectedVisitEntry.prescriptions && selectedVisitEntry.prescriptions.length > 0 && (
                <Typography variant="body2" gutterBottom>
                  <strong>Назначения:</strong> {selectedVisitEntry.prescriptions[0].text}
                </Typography>
              )}
              {selectedVisitEntry.recommendations && selectedVisitEntry.recommendations.length > 0 && (
                <Typography variant="body2" gutterBottom>
                  <strong>Рекомендации:</strong> {selectedVisitEntry.recommendations[0].text}
                </Typography>
              )}
              {selectedVisitEntry.test_referrals && selectedVisitEntry.test_referrals.length > 0 && (
                <Typography variant="body2" gutterBottom>
                  <strong>Назначенные анализы:</strong> {selectedVisitEntry.test_referrals.map(ref => ref.test_type_name).join(', ')}
                </Typography>
              )}
              {selectedVisitEntry.notes && (
                <Typography variant="body2" gutterBottom>
                  <strong>Заметки:</strong> {selectedVisitEntry.notes}
                </Typography>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsDialogOpen(false)} color="primary">
            Закрыть
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PatientVisit; 