import React, { useState, useEffect } from 'react';
import { 
  FormControl, 
  InputLabel, 
  Select, 
  MenuItem, 
  Typography, 
  Paper, 
  Divider,
  CircularProgress,
  Alert,
  Box,
  TextField,
  FormHelperText,
  Grid,
  Button
} from '@mui/material';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import AllAppointmentService from '../../services/for_appointments/All_Roles';
import RegistrarService from '../../services/for_appointments/Registrar';

/**
 * Переиспользуемый компонент для фильтрации врачей по отделению и специализации
 * @param {Object} props
 * @param {Function} props.onDepartmentChange - Функция обратного вызова при изменении отделения
 * @param {Function} props.onSpecializationChange - Функция обратного вызова при изменении специализации
 * @param {Function} props.onDoctorsLoaded - Функция обратного вызова при загрузке врачей (необязательно)
 * @param {boolean} props.compact - Компактный режим отображения (без бумажного контейнера)
 */
const DoctorFilters = ({ 
  onDepartmentChange,
  onSpecializationChange,
  onDoctorsLoaded,
  compact = false
}) => {
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('');
  const [departmentDescription, setDepartmentDescription] = useState('');
  const [error, setError] = useState(null);
  const [loadingSpecializations, setLoadingSpecializations] = useState(true);
  const [specializationsError, setSpecializationsError] = useState(null);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctors, setDoctors] = useState([]);
  const [doctorsError, setDoctorsError] = useState(null);
  
  // Загрузка отделений
  const fetchDepartments = async () => {
    try {
      console.log('Загружаем отделения...');
      const deptList = await AllAppointmentService.getDepartments();
      console.log('Полученные отделения:', deptList);
      let depts = [];
      if (Array.isArray(deptList)) {
        depts = deptList;
      } else if (deptList && Array.isArray(deptList.results)) {
        depts = deptList.results;
      } else {
        depts = [];
      }
      setDepartments(depts);
      if (depts.length > 0) {
        setSelectedDepartment(depts[0].department_id);
        setDepartmentDescription(depts[0].description || '');
        
        // Уведомляем родительский компонент
        if (onDepartmentChange) {
          onDepartmentChange(depts[0].department_id);
        }
      }
    } catch (error) {
      console.error('Ошибка при загрузке отделений:', error);
      setError('Ошибка при загрузке отделений: ' + (error.message || 'Неизвестная ошибка'));
    }
  };
  
  const loadSpecializations = async (departmentId) => {
    setLoadingSpecializations(true);
    setSpecializations([]);
    if (departmentId) {
      try {
        console.log(`Загружаем специализации для отделения ${departmentId}...`);
        const specList = await AllAppointmentService.getSpecializationsByDepartment(departmentId);
        console.log(`Полученные специализации для отделения ${departmentId}:`, specList);
        let specs = [];
        
        // Проверка формата данных
        if (Array.isArray(specList)) {
          specs = specList;
        } else if (specList && specList.results && Array.isArray(specList.results)) {
          specs = specList.results;
        }
        
        setSpecializations(specs);
        if (onDepartmentChange) onDepartmentChange(departmentId);
      } catch (error) {
        console.error('Ошибка загрузки специализаций:', error);
        setSpecializationsError('Не удалось загрузить специализации');
      }
    }
    setLoadingSpecializations(false);
  };
  
  const loadDoctorsByDepartment = async (departmentId) => {
    setLoadingDoctors(true);
    setDoctors([]);
    if (departmentId) {
      try {
        console.log(`Загружаем врачей для отделения ${departmentId}...`);
        const doctorList = await AllAppointmentService.getDoctorsByDepartment(departmentId, { detailed: true });
        console.log(`Полученные врачи для отделения ${departmentId}:`, doctorList);
        let doctorsData = [];
        
        // Проверка формата данных
        if (Array.isArray(doctorList)) {
          doctorsData = doctorList;
        } else if (doctorList && doctorList.results && Array.isArray(doctorList.results)) {
          doctorsData = doctorList.results;
        }
        
        setDoctors(doctorsData);
        if (onDoctorsLoaded) onDoctorsLoaded(doctorsData);
      } catch (error) {
        console.error('Ошибка загрузки врачей по отделению:', error);
        setDoctorsError('Не удалось загрузить врачей отделения');
      }
    }
    setLoadingDoctors(false);
  };

  const loadDoctorsBySpecialization = async (specializationId) => {
    setLoadingDoctors(true);
    setDoctors([]);
    if (specializationId) {
      try {
        console.log(`Загружаем врачей для специализации ${specializationId}...`);
        const doctorList = await AllAppointmentService.getDoctorsBySpecialization(specializationId, { detailed: true });
        console.log(`Полученные врачи для специализации ${specializationId}:`, doctorList);
        let doctorsData = [];
        
        // Проверка формата данных
        if (Array.isArray(doctorList)) {
          doctorsData = doctorList;
        } else if (doctorList && doctorList.results && Array.isArray(doctorList.results)) {
          doctorsData = doctorList.results;
        }
        
        setDoctors(doctorsData);
        if (onDoctorsLoaded) onDoctorsLoaded(doctorsData);
      } catch (error) {
        console.error('Ошибка загрузки врачей по специализации:', error);
        setDoctorsError('Не удалось загрузить врачей специализации');
      }
    }
    setLoadingDoctors(false);
  };
  
  // Загружаем данные при монтировании компонента
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      setError(null);
      await fetchDepartments();
      setLoading(false);
    };
    
    init();
  }, []);
  
  // Загружаем специализации и врачей при изменении выбранного отделения
  useEffect(() => {
    if (selectedDepartment) {
      // Находим выбранный департамент для отображения описания
      const department = departments.find(dept => dept.department_id === selectedDepartment);
      if (department) {
        setDepartmentDescription(department.description || '');
      }
      
      // Загружаем специализации для выбранного департамента
      loadSpecializations(selectedDepartment);
      
      // Загружаем врачей для выбранного департамента
      loadDoctorsByDepartment(selectedDepartment);
    }
  }, [selectedDepartment]);
  
  // Загружаем врачей при изменении выбранной специализации
  useEffect(() => {
    if (selectedSpecialization) {
      loadDoctorsBySpecialization(selectedSpecialization);
    } else if (selectedDepartment) {
      // Если выбрано 'Все специализации', показываем всех врачей департамента
      loadDoctorsByDepartment(selectedDepartment);
    }
  }, [selectedSpecialization]);
  
  // Обработчик изменения выбранного отделения
  const handleDepartmentChange = (e) => {
    const newDepartment = e.target.value;
    setSelectedDepartment(newDepartment);
    
    // Уведомляем родительский компонент
    if (onDepartmentChange) {
      onDepartmentChange(newDepartment);
    }
  };
  
  // Обработчик изменения выбранной специализации
  const handleSpecializationChange = (e) => {
    const newSpecialization = e.target.value;
    setSelectedSpecialization(newSpecialization);
    
    // Уведомляем родительский компонент
    if (onSpecializationChange) {
      onSpecializationChange(newSpecialization);
    }
  };
  
  if (loading) {
    return (
      <Box sx={{ py: 2, textAlign: 'center' }}>
        <CircularProgress size={24} />
        <Typography variant="body2" sx={{ mt: 1 }}>
          Загрузка фильтров...
        </Typography>
      </Box>
    );
  }
  
  const filterContent = (
    <>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel id="department-select-label">Выберите отделение</InputLabel>
        <Select
          labelId="department-select-label"
          id="department-select"
          value={selectedDepartment || ''}
          label="Выберите отделение"
          onChange={handleDepartmentChange}
        >
          {departments.map(dept => (
            <MenuItem key={dept.department_id} value={dept.department_id}>
              {dept.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      
      {departmentDescription && (
        <Typography 
          variant="body2" 
          color="#fff" 
          sx={{ 
            mb: 3, 
            mt: 1, 
            backgroundColor: '#2e3a59', 
            borderRadius: 2, 
            px: 2, 
            py: 1
          }}
        >
          {departmentDescription}
        </Typography>
      )}
      
      <Divider sx={{ mb: 3 }} />
      
      {specializations.length > 0 && (
        <FormControl fullWidth>
          <InputLabel id="specialization-select-label" shrink>
            Выберите специализацию (опционально)
          </InputLabel>
          <Select
            labelId="specialization-select-label"
            id="specialization-select"
            value={selectedSpecialization || ''}
            label="Выберите специализацию (опционально)"
            onChange={handleSpecializationChange}
            displayEmpty
          >
            <MenuItem value="">
              <em>Все специализации</em>
            </MenuItem>
            {specializations.map(spec => (
              <MenuItem key={spec.specialization_id} value={spec.specialization_id}>
                {spec.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}
    </>
  );
  
  // Возвращаем содержимое в зависимости от режима отображения
  return compact ? (
    <Box sx={{ mb: 3 }}>
      {filterContent}
    </Box>
  ) : (
    <Paper sx={{ mb: 4, p: 3 }}>
      {filterContent}
    </Paper>
  );
};

export default DoctorFilters; 