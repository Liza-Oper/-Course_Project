import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Container,
  Typography, 
  Paper, 
  Box, 
  TextField, 
  InputAdornment,
  Button,
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow,
  TablePagination,
  CircularProgress,
  Alert,
  Chip,
  IconButton,
  Tooltip,
  Grid,
  Divider
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import HistoryIcon from '@mui/icons-material/History';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import DocAndRegAppointmentService from '../../services/for_appointments/DoctorAndRegister';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { useApp } from '../../context/AppContext';

/**
 * Компонент для отображения списка пациентов для регистратора
 */
const RegistrarPatientList = () => {
  const navigate = useNavigate();
  const { addNotification } = useApp();
  
  // Состояния данных
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  
  // Состояния фильтрации
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTimeout, setSearchTimeout] = useState(null);
  
  // Загрузка данных с пагинацией и поиском
  useEffect(() => {
    const fetchPatients = async () => {
      try {
        setLoading(true);
        
        const params = {
          limit: rowsPerPage,
          offset: page * rowsPerPage
        };
        
        if (searchQuery.trim()) {
          params.search = searchQuery;
        }
        
        const response = await DocAndRegAppointmentService.getPatients(params);
        
        // Если API возвращает данные в формате с пагинацией
        if (response && response.results !== undefined) {
          setPatients(response.results);
          setTotalCount(response.count || 0);
        }
        // Если API возвращает просто массив
        else if (Array.isArray(response)) {
          setPatients(response);
          setTotalCount(response.length);
        }
        // В случае неожиданного формата
        else {
          setPatients([]);
          setTotalCount(0);
        }
        
        setError(null);
      } catch (err) {
        console.error('Ошибка загрузки списка пациентов:', err);
        setError('Не удалось загрузить список пациентов');
        addNotification('Не удалось загрузить список пациентов', 'error');
      } finally {
        setLoading(false);
      }
    };
    
    fetchPatients();
  }, [page, rowsPerPage, searchQuery, addNotification]);
  
  // Обработчики пагинации
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };
  
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };
  
  // Обработчик поиска с задержкой
  const handleSearchChange = (event) => {
    const value = event.target.value;
    
    // Отменяем предыдущий таймаут
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    // Устанавливаем новый таймаут для избежания частых запросов
    const timeout = setTimeout(() => {
      setSearchQuery(value);
      setPage(0); // Сбрасываем страницу при новом поиске
    }, 300);
    
    setSearchTimeout(timeout);
  };
  
  // Форматирование даты рождения
  const formatBirthDate = (dateString) => {
    if (!dateString) return '—';
    try {
      return format(new Date(dateString), 'dd.MM.yyyy', { locale: ru });
    } catch (error) {
      return dateString;
    }
  };
  
  // Переход к истории пациента
  const handleViewPatientHistory = (patientId) => {
    navigate(`/patient/${patientId}`);
  };
  
  // Переход к созданию записи на прием
  const handleCreateAppointment = (patient) => {
    navigate('/registrar-appointment', { state: { selectedPatient: patient } });
  };
  
  // Переход к форме добавления нового пациента
  const handleAddPatient = () => {
    navigate('/register', { state: { userType: 'patient', redirectTo: '/patients' } });
  };

  // Переход к форме незарегистрированного пациента
  const handleUnregisteredPatient = () => {
    navigate('/unregistered-patient');
  };
  
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Список пациентов</Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button 
            variant="contained" 
            color="primary" 
            startIcon={<PersonAddIcon />}
            onClick={handleAddPatient}
          >
            Добавить пациента
          </Button>
          <Button 
            variant="outlined" 
            color="primary" 
            startIcon={<PersonOutlineIcon />}
            onClick={handleUnregisteredPatient}
          >
            Незарегистрированный пациент
          </Button>
        </Box>
      </Box>
      
      {/* Поиск */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <TextField
          fullWidth
          placeholder="Поиск пациента по ФИО, №Мед.карты, телефону или email"
          onChange={handleSearchChange}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
        />
      </Paper>
      
      {/* Список пациентов */}
      {loading ? (
        <Box display="flex" justifyContent="center" alignItems="center" height="200px">
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      ) : patients.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography>
            {searchQuery.trim() ? 'Нет пациентов, соответствующих критериям поиска' : 'Список пациентов пуст'}
          </Typography>
          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Не нашли пациента в системе?
            </Typography>
            <Button
              variant="outlined"
              color="primary"
              onClick={handleUnregisteredPatient}
              startIcon={<PersonOutlineIcon />}
              sx={{ mt: 1 }}
            >
              Добавить незарегистрированного пациента
            </Button>
          </Box>
        </Paper>
      ) : (
        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>ФИО</TableCell>
                  <TableCell>Дата рождения</TableCell>
                  <TableCell>Телефон</TableCell>
                  <TableCell>№Мед.карты</TableCell>
                  <TableCell>Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {patients.map((patient) => (
                  <TableRow key={patient.user_id}>
                    <TableCell>
                      {patient.last_name} {patient.first_name} {patient.patronymic || ''}
                    </TableCell>
                    <TableCell>{formatBirthDate(patient.birth_date)}</TableCell>
                    <TableCell>{patient.phone || '—'}</TableCell>
                    <TableCell>{patient.medical_record?.record_id?.substring(0, 8) || '—'}</TableCell>
                    <TableCell>
                      <Grid container spacing={1}>
                        <Grid item>
                          <Tooltip title="Записать на приём">
                            <Button 
                              variant="outlined" 
                              size="small" 
                              startIcon={<CalendarTodayIcon />}
                              onClick={() => handleCreateAppointment(patient)}
                            >
                              Записать
                            </Button>
                          </Tooltip>
                        </Grid>
                        <Grid item>
                          <Tooltip title="История пациента">
                            <Button
                              variant="outlined"
                              size="small"
                              startIcon={<HistoryIcon />}
                              onClick={() => handleViewPatientHistory(patient.user_id)}
                            >
                              История
                            </Button>
                          </Tooltip>
                        </Grid>
                      </Grid>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          
          <TablePagination
            rowsPerPageOptions={[5, 10, 25, 50]}
            component="div"
            count={totalCount}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            labelRowsPerPage="Строк на странице:"
            labelDisplayedRows={({ from, to, count }) => `${from}–${to} из ${count !== -1 ? count : `более ${to}`}`}
          />
        </Paper>
      )}

      {/* Информация о незарегистрированных пациентах */}
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" gutterBottom>
          Незарегистрированные пациенты
        </Typography>
        <Divider sx={{ mb: 2 }} />
        <Typography variant="body2" paragraph>
          Для работы с незарегистрированными пациентами (без учетной записи в системе) используйте специальную форму.
        </Typography>
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Button
            variant="contained"
            color="primary"
            onClick={handleUnregisteredPatient}
            startIcon={<PersonOutlineIcon />}
          >
            Открыть форму незарегистрированного пациента
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default RegistrarPatientList;