import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, 
  Typography, 
  Paper, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow,
  Button,
  CircularProgress,
  Alert,
  TextField,
  InputAdornment,
  IconButton,
  Chip
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import HistoryIcon from '@mui/icons-material/History';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { useApp } from '../../context/AppContext';
import DoctorAppointmentService from '../../services/for_appointments/Doctor';


/**
 * Компонент для отображения списка пациентов врача
 */
const PatientList = () => {
  const navigate = useNavigate();
  const { addNotification } = useApp();

  // Состояния данных
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Состояния фильтрации
  const [searchQuery, setSearchQuery] = useState('');
  
  // Загрузка данных
  useEffect(() => {
    const fetchPatients = async () => {
      try {
        setLoading(true);
        
        // В API должен быть соответствующий эндпоинт для получения пациентов врача
        const response = await DoctorAppointmentService.getDoctorPatients();
        setPatients(response.results || response || []);
        
        setLoading(false);
      } catch (err) {
        console.error('Ошибка загрузки списка пациентов:', err);
        setError('Не удалось загрузить список пациентов');
        setLoading(false);
        addNotification('Не удалось загрузить список пациентов', 'error');
      }
    };
    
    fetchPatients();
  }, [addNotification]);
  
  // Фильтрация пациентов
  const filteredPatients = () => {
    if (!searchQuery.trim()) return patients;
    
    return patients.filter(patient => {
      const fullName = `${patient.last_name} ${patient.first_name} ${patient.patronymic || ''}`.toLowerCase();
      return fullName.includes(searchQuery.toLowerCase());
    });
  };
  
  // Форматирование данных
  const formatDate = (dateString) => {
    if (!dateString) return '—';
    return format(new Date(dateString), 'dd.MM.yyyy', { locale: ru });
  };
  
  // Переход к истории болезни
  const handleViewMedicalHistory = (patientId) => {
    navigate(`/patient-medical-history/${patientId}`);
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
  
  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>Список пациентов</Typography>
      
      {/* Поиск */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <TextField
          fullWidth
          placeholder="Поиск пациента по ФИО"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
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
      <Paper>
        {filteredPatients().length === 0 ? (
          <Box p={3} textAlign="center">
            <Typography color="textSecondary">
              {patients.length === 0 ? 'Список пациентов пуст' : 'Нет пациентов, соответствующих критериям поиска'}
            </Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>ФИО</TableCell>
                  <TableCell>Дата рождения</TableCell>
                  <TableCell>Телефон</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredPatients().map((patient) => (
                  <TableRow key={patient.user_id}>
                    <TableCell>
                      {patient.last_name} {patient.first_name} {patient.patronymic || ''}
                    </TableCell>
                    <TableCell>{formatDate(patient.birth_date)}</TableCell>
                    <TableCell>{patient.phone || '—'}</TableCell>
                    <TableCell>{patient.email || '—'}</TableCell>
                    <TableCell>
                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={<HistoryIcon />}
                        onClick={() => handleViewMedicalHistory(patient.user_id)}
                      >
                        История болезни
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Box>
  );
};

export default PatientList; 