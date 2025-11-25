import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Box, 
  Typography, 
  Card, 
  CardContent, 
  Grid, 
  Divider, 
  List, 
  ListItem, 
  ListItemText, 
  CircularProgress, 
  Paper,
  Tabs,
  Tab,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Alert,
  IconButton,
  TableContainer,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DownloadIcon from '@mui/icons-material/Download';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import DocAndRegAppointmentService from '../../services/for_appointments/DoctorAndRegister';
import PatientAndDoctorAppointmentService from '../../services/for_appointments/PatientAndDoctor';

import labResultsService from '../../services/labResultsService';

// Компонент для просмотра полной истории болезни пациента
const PatientMedicalHistory = () => {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const theme = useTheme();
  const { addNotification } = useApp();
  const { currentUser } = useAuth();
  
  // Состояния данных
  const [patient, setPatient] = useState(null);
  const [medicalRecord, setMedicalRecord] = useState(null);
  const [labResults, setLabResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Состояния UI
  const [currentTab, setCurrentTab] = useState(0);
  const [selectedVisitEntry, setSelectedVisitEntry] = useState(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedLabResult, setSelectedLabResult] = useState(null);
  const [labResultDialogOpen, setLabResultDialogOpen] = useState(false);
  
  // Загрузка данных
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Получаем информацию о пациенте
        const patientData = await DocAndRegAppointmentService.getPatientById(patientId);
        setPatient(patientData);
        
        // Получаем медкарту пациента с подробной информацией о врачах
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
        
        // Получаем результаты анализов
        try {
          const labResultsData = await labResultsService.getPatientLabResults({ patient_id: patientId });
          setLabResults(labResultsData.results || labResultsData || []);
        } catch (err) {
          console.warn('Не удалось загрузить результаты анализов:', err);
          setLabResults([]);
        }
        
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
  
  // Просмотр детальной информации о визите
  const handleViewVisitDetails = (entry) => {
    setSelectedVisitEntry(entry);
    setDetailsDialogOpen(true);
  };
  
  // Просмотр результата анализа
  const handleViewLabResult = (result) => {
    setSelectedLabResult(result);
    setLabResultDialogOpen(true);
  };
  
  // Скачивание файла результата анализа
  const handleDownloadLabFile = async (fileUrl) => {
    try {
      const blob = await labResultsService.downloadResultFile(fileUrl);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `result_${selectedLabResult.result_id}.pdf`; // или другое подходящее имя файла
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      console.error('Ошибка при скачивании файла:', err);
      addNotification('Не удалось скачать файл', 'error');
    }
  };
  
  // Обработчик изменения вкладки
  const handleTabChange = (event, newValue) => {
    setCurrentTab(newValue);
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
  
  // Сортировка истории визитов по дате (от новых к старым)
  const sortedEntries = medicalRecord?.entries
    ? [...medicalRecord.entries].sort((a, b) => new Date(b.visit_date) - new Date(a.visit_date))
    : [];
  
  // Сортировка результатов анализов по дате (от новых к старым)
  const sortedLabResults = labResults && labResults.length 
    ? [...labResults].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    : [];
  
  return (
    <Box sx={{ my: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">История болезни пациента</Typography>
        <Button variant="outlined" onClick={() => navigate(-1)}>Назад</Button>
      </Box>
      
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
        </CardContent>
      </Card>
      
      {!medicalRecord ? (
        <Alert severity="info" sx={{ mb: 3 }}>
          У данного пациента еще нет медицинской карты
        </Alert>
      ) : (
        <Paper sx={{ mb: 3 }}>
          <Tabs
            value={currentTab}
            onChange={handleTabChange}
            indicatorColor="primary"
            textColor="primary"
            sx={{ borderBottom: 1, borderColor: 'divider' }}
          >
            <Tab label="История визитов" />
            <Tab label="Результаты анализов" />
          </Tabs>
          
          {/* Вкладка с историей визитов */}
          <Box sx={{ p: 3, display: currentTab === 0 ? 'block' : 'none' }}>
            {sortedEntries.length === 0 ? (
              <Typography variant="body2" color="textSecondary">
                История визитов отсутствует
              </Typography>
            ) : (
              <List>
                {sortedEntries.map((entry) => (
                  <Paper key={entry.entry_id} elevation={1} sx={{ mb: 2 }}>
                    <Accordion>
                      <AccordionSummary
                        expandIcon={<ExpandMoreIcon />}
                        aria-controls={`panel-${entry.entry_id}-content`}
                        id={`panel-${entry.entry_id}-header`}
                      >
                        <Grid container spacing={2} alignItems="center">
                          <Grid item xs={3}>
                            <Typography variant="subtitle1">
                              {format(new Date(entry.visit_date), 'dd.MM.yyyy', { locale: ru })}
                            </Typography>
                          </Grid>
                          <Grid item xs={5}>
                            <Typography variant="body2">
                              {entry.doctor_name || 'Врач не указан'}
                            </Typography>
                          </Grid>
                          <Grid item xs={4} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                            {entry.diagnoses && entry.diagnoses.length > 0 && (
                              <Chip label={entry.diagnoses[0].text} size="small" color="primary" />
                            )}
                          </Grid>
                        </Grid>
                      </AccordionSummary>
                      <AccordionDetails>
                        <Grid container spacing={2}>
                          <Grid item xs={12}>
                            <Typography variant="subtitle2">Диагноз:</Typography>
                            {entry.diagnoses && entry.diagnoses.length > 0 ? (
                              <Typography variant="body2">{entry.diagnoses[0].text}</Typography>
                            ) : (
                              <Typography variant="body2" color="textSecondary">Диагноз не указан</Typography>
                            )}
                          </Grid>
                          <Grid item xs={12}>
                            <Typography variant="subtitle2">Назначения:</Typography>
                            {entry.prescriptions && entry.prescriptions.length > 0 ? (
                              <Typography variant="body2">{entry.prescriptions[0].text}</Typography>
                            ) : (
                              <Typography variant="body2" color="textSecondary">Назначения не указаны</Typography>
                            )}
                          </Grid>
                          <Grid item xs={12}>
                            <Typography variant="subtitle2">Рекомендации:</Typography>
                            {entry.recommendations && entry.recommendations.length > 0 ? (
                              <Typography variant="body2">{entry.recommendations[0].text}</Typography>
                            ) : (
                              <Typography variant="body2" color="textSecondary">Рекомендации не указаны</Typography>
                            )}
                          </Grid>
                          <Grid item xs={12}>
                            <Typography variant="subtitle2">Примечания:</Typography>
                            <Typography variant="body2">{entry.notes || 'Нет примечаний'}</Typography>
                          </Grid>
                          {/* Назначенные анализы (test_referrals) */}
                          {entry.test_referrals && entry.test_referrals.length > 0 && (
                            <Grid item xs={12}>
                              <Typography variant="subtitle2" gutterBottom>Назначенные анализы:</Typography>
                              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
                                {entry.test_referrals.map((ref) => (
                                  <Chip
                                    key={ref.id || ref.test_type_name}
                                    label={ref.test_type_name}
                                    size="small"
                                    color="info"
                                  />
                                ))}
                              </Box>
                            </Grid>
                          )}
                          {/* Связанные результаты анализов */}
                          {entry.lab_results && entry.lab_results.length > 0 && (
                            <Grid item xs={12}>
                              <Divider sx={{ my: 2 }} />
                              <Typography variant="subtitle2" gutterBottom>Связанные результаты анализов:</Typography>
                              <List dense>
                                {entry.lab_results.map(result => (
                                  <ListItem key={result.result_id} button onClick={() => handleViewLabResult(result)}>
                                    <ListItemText 
                                      primary={result.analysis_type?.name} 
                                      secondary={format(new Date(result.created_at), 'dd.MM.yyyy', { locale: ru })} 
                                    />
                                  </ListItem>
                                ))}
                              </List>
                            </Grid>
                          )}
                        </Grid>
                      </AccordionDetails>
                    </Accordion>
                  </Paper>
                ))}
              </List>
            )}
          </Box>
          
          {/* Вкладка с результатами анализов */}
          <Box sx={{ p: 3, display: currentTab === 1 ? 'block' : 'none' }}>
            {sortedLabResults.length === 0 ? (
              <Typography variant="body2" color="textSecondary">
                Результаты анализов отсутствуют
              </Typography>
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Дата</TableCell>
                      <TableCell>Тип анализа</TableCell>
                      <TableCell>Статус</TableCell>
                      <TableCell>Действия</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {sortedLabResults.map(result => (
                      <TableRow key={result.result_id}>
                        <TableCell>{format(new Date(result.created_at), 'dd.MM.yyyy', { locale: ru })}</TableCell>
                        <TableCell>{result.analysis_type?.name || 'Неизвестный тип'}</TableCell>
                        <TableCell>
                          {result.status === 'pending' && <Chip label="Ожидает" color="warning" size="small" />}
                          {result.status === 'in_progress' && <Chip label="В процессе" color="info" size="small" />}
                          {result.status === 'ready' && <Chip label="Выполнен" color="success" size="small" />}
                          {result.status === 'delivered' && <Chip label="Доставлен" color="default" size="small" />}
                          {!['pending', 'in_progress', 'ready', 'delivered'].includes(result.status) && result.status}
                          {console.log('Статус:', result.status, typeof result.status)}
                        </TableCell>
                        <TableCell>
                          <IconButton 
                            color="primary" 
                            size="small" 
                            onClick={() => handleViewLabResult(result)}
                            title="Просмотр результата"
                          >
                            <VisibilityIcon />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>
        </Paper>
      )}
      
      {/* Диалог с результатом анализа */}
      <Dialog
        open={labResultDialogOpen}
        onClose={() => setLabResultDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h6">Результат анализа</Typography>
            <IconButton onClick={() => setLabResultDialogOpen(false)}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          {selectedLabResult && (
            <Box>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2">Тип анализа:</Typography>
                  <Typography variant="body1" gutterBottom>{selectedLabResult.analysis_type?.name}</Typography>
                  
                  <Typography variant="subtitle2" sx={{ mt: 2 }}>Дата и время:</Typography>
                  <Typography variant="body1" gutterBottom>
                    {format(new Date(selectedLabResult.created_at), 'dd.MM.yyyy HH:mm', { locale: ru })}
                  </Typography>
                  
                  <Typography variant="subtitle2" sx={{ mt: 2 }}>Комментарий:</Typography>
                  <Typography variant="body1" gutterBottom>{selectedLabResult.comment || '-'}</Typography>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2">Показатели:</Typography>
                  <Box sx={{ bgcolor: theme.palette.action.hover, p: 2, borderRadius: 2, mb: 2 }}>
                    {selectedLabResult.results_data && Object.keys(selectedLabResult.results_data).length > 0 ? (
                      <List dense>
                        {Object.entries(selectedLabResult.results_data).map(([key, value]) => (
                          <ListItem key={key}>
                            <ListItemText 
                              primary={value.name}
                              secondary={
                                <>
                                  <span><b>Уровень у пациента:</b> {value.value} {value.unit}</span><br />
                                  {value.reference_range && (
                                    <span style={{ color: '#90caf9' }}>
                                      <b>Норма:</b> {typeof value.reference_range === 'object' && value.reference_range !== null
                                        ? `${value.reference_range.min ?? ''} - ${value.reference_range.max ?? ''} ${value.unit || ''}`
                                        : `${value.reference_range} ${value.unit || ''}`
                                      }
                                    </span>
                                  )}
                                </>
                              }
                            />
                          </ListItem>
                        ))}
                      </List>
                    ) : (
                      <Typography color="text.secondary">Нет данных</Typography>
                    )}
                  </Box>
                  
                  {selectedLabResult.file_url && (
                    <Button
                      onClick={() => handleDownloadLabFile(selectedLabResult.file_url)}
                      startIcon={<DownloadIcon />}
                      variant="outlined"
                      sx={{ mt: 1 }}
                    >
                      Скачать файл
                    </Button>
                  )}
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLabResultDialogOpen(false)}>Закрыть</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PatientMedicalHistory; 