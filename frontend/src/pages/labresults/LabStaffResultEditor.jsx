import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, TextField, Button, Grid, FormControl, InputLabel,
  Select, MenuItem, CircularProgress, Stack, IconButton, Divider, Alert,
  useMediaQuery
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { labResultsService, userService } from '../../services';

const defaultResultData = {
  patient_id: '',
  doctor_id: '',
  analysis_type_id: '',
  results_data: {},
  comment: '',
  status: 'pending',
  files: []
};

const LabStaffResultEditor = ({ result, onSave, onCancel, testTypes, isNew = false }) => {
  const [formData, setFormData] = useState(
    isNew ? defaultResultData : {
      patient_id: result?.patient?.user_id || '',
      doctor_id: result?.doctor?.user_id || '',
      analysis_type_id: result?.analysis_type?.id || '',
      results_data: result?.results_data || {},
      comment: result?.comment || '',
      status: result?.status || 'pending',
      files: []
    }
  );
  
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchPatient, setSearchPatient] = useState('');
  const [searchDoctor, setSearchDoctor] = useState('');
  const [error, setError] = useState('');
  const [indicators, setIndicators] = useState([]);
  const [referringDoctorSpecialty, setReferringDoctorSpecialty] = useState('');

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // Загрузка списка пациентов и врачей
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const patientsData = await userService.getPatients();
        setPatients(patientsData);
        
        // Получаем информацию о враче, который направил анализ
        let specialtyFilter = '';
        if (result?.doctor?.user_id) {
          try {
            // Пробуем получить детальную информацию о враче с его специализацией
            const doctorDetails = await userService.getDoctorById(result.doctor.user_id);
            if (doctorDetails && doctorDetails.specialization) {
              specialtyFilter = doctorDetails.specialization.name || doctorDetails.specialization;
              setReferringDoctorSpecialty(specialtyFilter);
            }
          } catch (err) {
            console.error('Не удалось получить информацию о специализации врача:', err);
            // Если не удалось получить специализацию, продолжаем работу
          }
        }
        
        // Загружаем список врачей, возможно отфильтрованный по специализации
        const doctorsData = await userService.getDoctors({ 
          specialization: specialtyFilter 
        });
        
        // После загрузки и добавления врача вручную:
        let validDoctors = Array.isArray(doctorsData) ? doctorsData.filter(doc => doc && typeof doc.user_id === 'string' && doc.user_id.trim() !== '') : [];
        // Если врач из результата не найден — добавим его, если он валиден
        if (
          result?.doctor &&
          typeof result.doctor.user_id === 'string' &&
          result.doctor.user_id.trim() !== '' &&
          !validDoctors.some(doc => doc.user_id === result.doctor.user_id)
        ) {
          validDoctors.push(result.doctor);
        }
        setDoctors(validDoctors);
      } catch (error) {
        console.error('Ошибка при загрузке пользователей:', error);
        setError('Не удалось загрузить список пользователей');
      }
    };
    
    fetchUsers();
  }, [result]);

  // Установка начальных индикаторов на основе results_data
  useEffect(() => {
    if (formData.results_data && Object.keys(formData.results_data).length > 0) {
      const initialIndicators = Object.entries(formData.results_data).map(([key, value]) => ({
        id: key,
        name: value.name || key,
        value: value.value || '',
        unit: value.unit || '',
        reference_min: value.reference_range ? value.reference_range.min : '',
        reference_max: value.reference_range ? value.reference_range.max : ''
      }));
      setIndicators(initialIndicators);
    } else {
      // Добавляем пустой индикатор по умолчанию
      setIndicators([{
        id: `indicator_${Date.now()}`,
        name: '',
        value: '',
        unit: '',
        reference_min: '',
        reference_max: ''
      }]);
    }
  }, []);

  // При изменении result нужно обновлять formData
  useEffect(() => {
    if (!isNew && result) {
      setFormData({
        patient_id: result.patient?.user_id || '',
        doctor_id: result.doctor?.user_id || '',
        analysis_type_id: result.analysis_type?.id || '',
        results_data: result.results_data || {},
        comment: result.comment || '',
        status: result.status || 'pending',
        files: []
      });
    }
  }, [isNew, result]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    if (e.target.files) {
      setFormData(prev => ({ ...prev, files: Array.from(e.target.files) }));
    }
  };

  const handleIndicatorChange = (index, field, value) => {
    const newIndicators = [...indicators];
    newIndicators[index] = { ...newIndicators[index], [field]: value };
    setIndicators(newIndicators);
    
    // Обновляем formData.results_data
    const newResultsData = {};
    indicators.forEach((indicator, idx) => {
      if (idx === index) {
        newResultsData[indicator.id] = {
          name: field === 'name' ? value : indicator.name,
          value: field === 'value' ? value : indicator.value,
          unit: field === 'unit' ? value : indicator.unit,
          reference_range: {
            min: field === 'reference_min' ? value : indicator.reference_min,
            max: field === 'reference_max' ? value : indicator.reference_max
          }
        };
      } else {
        newResultsData[indicator.id] = {
          name: indicator.name,
          value: indicator.value,
          unit: indicator.unit,
          reference_range: {
            min: indicator.reference_min,
            max: indicator.reference_max
          }
        };
      }
    });
    
    setFormData(prev => ({ ...prev, results_data: newResultsData }));
  };

  const addIndicator = () => {
    setIndicators([...indicators, {
      id: `indicator_${Date.now()}`,
      name: '',
      value: '',
      unit: '',
      reference_min: '',
      reference_max: ''
    }]);
  };

  const removeIndicator = (index) => {
    if (indicators.length > 1) {
      const newIndicators = indicators.filter((_, idx) => idx !== index);
      setIndicators(newIndicators);
      
      // Обновляем formData.results_data
      const newResultsData = {};
      newIndicators.forEach(indicator => {
        newResultsData[indicator.id] = {
          name: indicator.name,
          value: indicator.value,
          unit: indicator.unit,
          reference_range: {
            min: indicator.reference_min,
            max: indicator.reference_max
          }
        };
      });
      
      setFormData(prev => ({ ...prev, results_data: newResultsData }));
    }
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Проверка обязательных полей
      if (!formData.patient_id) {
        setError('Не выбран пациент');
        setLoading(false);
        return;
      }
      
      if (!formData.analysis_type_id) {
        setError('Не выбран тип анализа');
        setLoading(false);
        return;
      }
      
      // Подготовка данных для отправки
      const data = {
        patient_id: formData.patient_id,
        analysis_type_id: formData.analysis_type_id,
        results_data: formData.results_data,
        comment: formData.comment,
        status: formData.status
      };
      
      if (formData.doctor_id) {
        data.doctor_id = formData.doctor_id;
      }
      
      if (formData.files && formData.files.length > 0) {
        data.files = formData.files;
      }
      
      // Отправка запроса
      if (isNew) {
        await labResultsService.createLabResult(data);
      } else {
        await labResultsService.updateLabResult(result.result_id, data);
      }
      
      // Вызов колбэка успешного сохранения
      onSave();
    } catch (error) {
      console.error('Ошибка при сохранении результата анализа:', error);
      setError('Не удалось сохранить результат анализа');
    } finally {
      setLoading(false);
    }
  };

  const filteredPatients = searchPatient
    ? patients.filter(p => 
        `${p.last_name} ${p.first_name}`.toLowerCase().includes(searchPatient.toLowerCase())
      )
    : patients;

  const filteredDoctors = searchDoctor
    ? doctors.filter(d =>
        d && typeof d.user_id === 'string' && d.user_id.trim() !== '' &&
        (`${d.last_name} ${d.first_name}`.toLowerCase().includes(searchDoctor.toLowerCase()))
      )
    : doctors.filter(d => d && typeof d.user_id === 'string' && d.user_id.trim() !== '');

  return (
    <Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      <Grid container spacing={isMobile ? 1 : 3}>
        <Grid item xs={12} md={6}>
          <FormControl fullWidth margin="normal" size={isMobile ? 'small' : 'medium'}>
            <InputLabel id="patient-label">Пациент *</InputLabel>
            <Select
              labelId="patient-label"
              id="patient"
              name="patient_id"
              value={formData.patient_id}
              onChange={handleChange}
              label="Пациент *"
              required
            >
              <MenuItem value="">
                <em>Выберите пациента</em>
              </MenuItem>
              {filteredPatients.map((patient, idx) => (
                <MenuItem key={patient.user_id || `patient-${idx}`} value={patient.user_id}>
                  {patient.last_name} {patient.first_name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <FormControl fullWidth margin="normal" size={isMobile ? 'small' : 'medium'}>
            <InputLabel id="doctor-label">Врач (если назначено)</InputLabel>
            <Select
              labelId="doctor-label"
              id="doctor"
              name="doctor_id"
              value={formData.doctor_id || ''}
              onChange={handleChange}
              label="Врач (если назначено)"
            >
              <MenuItem value="">
                <em>Нет</em>
              </MenuItem>
              {filteredDoctors.map((doctor, idx) => (
                <MenuItem key={doctor.user_id || `doctor-${idx}`} value={doctor.user_id}>
                  {doctor.full_name}
                  {(doctor.specialization_name) && (
                    <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                      ({doctor.specialization_name})
                    </Typography>
                  )}
                </MenuItem>
              ))}
            </Select>
            {referringDoctorSpecialty && (
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                Фильтр по специальности направившего врача: {referringDoctorSpecialty}
              </Typography>
            )}
          </FormControl>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <FormControl fullWidth margin="normal" size={isMobile ? 'small' : 'medium'}>
            <InputLabel id="analysis-type-label">Тип анализа *</InputLabel>
            <Select
              labelId="analysis-type-label"
              id="analysis-type"
              name="analysis_type_id"
              value={formData.analysis_type_id}
              onChange={handleChange}
              label="Тип анализа *"
              required
              disabled={!isNew}
            >
              <MenuItem value="">
                <em>Выберите тип анализа</em>
              </MenuItem>
              {Array.isArray(testTypes) && testTypes.map((type, idx) => (
                <MenuItem key={type.id || `type-${idx}`} value={type.id}>
                  {type.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <FormControl fullWidth margin="normal" size={isMobile ? 'small' : 'medium'}>
            <InputLabel id="status-label">Статус</InputLabel>
            <Select
              labelId="status-label"
              id="status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              label="Статус"
            >
              <MenuItem key="pending" value="pending">Ожидает</MenuItem>
              <MenuItem key="in_progress" value="in_progress">В процессе</MenuItem>
              <MenuItem key="ready" value="ready">Выполнен</MenuItem>
              <MenuItem key="delivered" value="delivered">Доставлен</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        
        <Grid item xs={12}>
          <Typography variant={isMobile ? 'subtitle2' : 'subtitle1'} sx={{ mt: 2, mb: 1 }}>
            Показатели анализа
          </Typography>
          <Paper variant="outlined" sx={{ p: isMobile ? 1 : 2 }}>
            {indicators.map((indicator, index) => (
              <Box key={indicator.id || `${indicator.name}-${index}`} sx={{ mb: 2 }}>
                {index > 0 && <Divider sx={{ my: isMobile ? 1 : 2 }} />}
                <Grid container spacing={isMobile ? 1 : 2} alignItems="center">
                  <Grid item xs={12} md={4}>
                    <TextField
                      label="Показатель"
                      value={indicator.name}
                      onChange={(e) => handleIndicatorChange(index, 'name', e.target.value)}
                      fullWidth
                      size={isMobile ? 'small' : 'medium'}
                    />
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <TextField
                      label="Значение"
                      value={indicator.value}
                      onChange={(e) => handleIndicatorChange(index, 'value', e.target.value)}
                      fullWidth
                      size={isMobile ? 'small' : 'medium'}
                    />
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <TextField
                      label="Ед. изм."
                      value={indicator.unit}
                      onChange={(e) => handleIndicatorChange(index, 'unit', e.target.value)}
                      fullWidth
                      size={isMobile ? 'small' : 'medium'}
                    />
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <TextField
                        label="Реф. мин"
                        value={indicator.reference_min}
                        onChange={(e) => handleIndicatorChange(index, 'reference_min', e.target.value)}
                        size={isMobile ? 'small' : 'medium'}
                        sx={{ width: '45%' }}
                      />
                      <Typography>-</Typography>
                      <TextField
                        label="Реф. макс"
                        value={indicator.reference_max}
                        onChange={(e) => handleIndicatorChange(index, 'reference_max', e.target.value)}
                        size={isMobile ? 'small' : 'medium'}
                        sx={{ width: '45%' }}
                      />
                    </Stack>
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <IconButton
                      color="error"
                      onClick={() => removeIndicator(index)}
                      disabled={indicators.length === 1}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Grid>
                </Grid>
              </Box>
            ))}
            <Button
              startIcon={<AddIcon />}
              onClick={addIndicator}
              variant="outlined"
              sx={{ mt: 1 }}
              size={isMobile ? 'small' : 'medium'}
            >
              Добавить показатель
            </Button>
          </Paper>
        </Grid>
        
        <Grid item xs={12}>
          <TextField
            label="Комментарий лаборанта"
            name="comment"
            value={formData.comment}
            onChange={handleChange}
            multiline
            rows={4}
            fullWidth
            margin="normal"
            size={isMobile ? 'small' : 'medium'}
          />
        </Grid>
        
        <Grid item xs={12}>
          <Button
            variant="contained"
            component="label"
            sx={{ mr: 2 }}
            size={isMobile ? 'small' : 'medium'}
          >
            Прикрепить файл
            <input
              type="file"
              hidden
              onChange={handleFileChange}
              multiple
            />
          </Button>
          {formData.files && formData.files.length > 0 && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              Выбрано файлов: {formData.files.length}
            </Typography>
          )}
        </Grid>
        
        <Grid item xs={12}>
          <Stack direction={isMobile ? 'column' : 'row'} spacing={2} justifyContent="flex-end" sx={{ mt: 2 }}>
            <Button
              variant="outlined"
              onClick={onCancel}
              disabled={loading}
              size={isMobile ? 'small' : 'medium'}
            >
              Отмена
            </Button>
            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : null}
              size={isMobile ? 'small' : 'medium'}
            >
              {isNew ? 'Создать' : 'Сохранить'}
            </Button>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
};

export default LabStaffResultEditor; 