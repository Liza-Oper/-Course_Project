import React, { useState, useEffect } from 'react';
import { Container, Typography, Grid, Card, CardContent, CardActions, Button, Divider, Modal, Box, CircularProgress, Alert, TextField, Select, MenuItem, FormControl, InputLabel, Switch, FormControlLabel } from '@mui/material';
import DoctorFilters from '../../components/doctors/DoctorFilters';
import AllAppointmentService from '../../services/for_appointments/All_Roles';
import api from '../../services/api';
import AddDoctorComp from './AddDoctorComp';

export default function Doctors() {
  const [doctors, setDoctors] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('');
  const [openModal, setOpenModal] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState(null);
  const [doctorDetails, setDoctorDetails] = useState(null);
  const [doctorDetailsLoading, setDoctorDetailsLoading] = useState(false);
  const [doctorDetailsError, setDoctorDetailsError] = useState(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editDoctor, setEditDoctor] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');
  // Новое: справочники
  const [departments, setDepartments] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [specsByDept, setSpecsByDept] = useState([]);
  const [dictsLoading, setDictsLoading] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Фильтры
  const handleDepartmentChange = (departmentId) => {
    setSelectedDepartment(departmentId);
  };
  const handleSpecializationChange = (specializationId) => {
    setSelectedSpecialization(specializationId);
  };
  const handleDoctorsLoaded = (doctorsData) => {
    setDoctors(doctorsData);
  };

  // Модалка подробностей
  const handleOpenDoctorModal = async (doctorId) => {
    setSelectedDoctorId(doctorId);
    setOpenModal(true);
    setDoctorDetailsLoading(true);
    setDoctorDetailsError(null);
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
  // Загрузка справочников при открытии модалки
  const loadDictionaries = async (departmentId) => {
    setDictsLoading(true);
    try {
      const depts = await AllAppointmentService.getDepartments();
      let deptsArr = Array.isArray(depts) ? depts : depts.results || [];
      setDepartments(deptsArr);
      let specs = await AllAppointmentService.getSpecializations();
      let specsArr = Array.isArray(specs) ? specs : specs.results || [];
      setSpecializations(specsArr);
      // Для выбранного отделения — только его специализации
      if (departmentId) {
        const specsDept = await AllAppointmentService.getSpecializationsByDepartment(departmentId);
        setSpecsByDept(Array.isArray(specsDept) ? specsDept : specsDept.results || []);
      } else {
        setSpecsByDept([]);
      }
    } catch (e) {
      // ignore
    } finally {
      setDictsLoading(false);
    }
  };

  // Открыть модалку редактирования
  const handleEditClick = async (doctor) => {
    try {
      setEditLoading(true);
      // 1) Подтягиваем полные данные по API (DoctorSerializer)
      const { data: full } = await api.get(
        `/api/accounts/doctors/${doctor.doctor_id}/`,
        { params: { detailed: 'true' } }
      );
  
      // 2) Загружаем справочники для полей select
      await loadDictionaries(full.department_id);
  
      // 3) Собираем черновик на основе полной модели
      const draft = {
        doctor_id: full.doctor_id,
        first_name:      full.first_name,
        last_name:       full.last_name,
        patronymic:      full.patronymic || '',
        email:           full.email,
        phone:           full.phone || '',
        gender:          full.gender,
        birth_date:      full.birth_date,
        address:         full.address || '',
        department_id:   full.department_id,
        specialization_id: full.specialization_id,
        experience_years: full.experience_years,
        education:        full.education || '',
        services:         full.services || '',
        additional_info:  full.additional_info || '',
        is_available:     full.is_available,
        is_active:        full.is_active,
      };
  
      setEditDraft(draft);
      setEditDoctor(full);
      setEditModalOpen(true);
    } catch (e) {
      console.error(e);
      // можно показать ошибку
    } finally {
      setEditLoading(false);
    }
  };
  

  // Обработка изменения полей формы
  const handleEditFieldChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditDraft((prev) => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value,
      /** если меняем отделение, сбрасываем спец-ю */
      ...(name === 'department_id' ? { specialization_id: '' } : {})
    }));
  };

  // Сохранить изменения
  const handleEditSave = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    setEditError('');
    try {
      const payload = { ...editDraft };
      if (payload.department_id) payload.department_id = Number(payload.department_id);
      if (payload.specialization_id) payload.specialization_id = Number(payload.specialization_id);
      if (payload.experience_years) payload.experience_years = Number(payload.experience_years);
      // Если пароль не пустой — добавляем в payload
      if (!payload.password) {
        delete payload.password;
      }
      const response = await api.put(`/api/accounts/doctors/${editDraft.doctor_id}/`, payload);
      setDoctors((prev) => prev.map((doc) => doc.doctor_id === editDraft.doctor_id ? response.data : doc));
      setEditModalOpen(false);
    } catch (error) {
      console.error('Validation errors:', error.response?.data);
      // А потом покажем пользователю
      setEditError(
        // если есть общий ключ detail
        error.response?.data?.detail
        // иначе — сериализованные под-поля
        || JSON.stringify(error.response?.data)
        || 'Ошибка при сохранении'
      );
    } finally {
      setEditLoading(false);
    }
  };

  // Открыть модалку добавления
  const handleAddClick = () => {
    setAddModalOpen(true);
  };

  // После успешного добавления
  const handleAddSuccess = (newDoctor) => {
    setDoctors((prev) => [...prev, newDoctor]);
  };

  // После успешного редактирования
  const handleEditSuccess = (updatedDoctor) => {
    setDoctors((prev) => prev.map((doc) => doc.doctor_id === updatedDoctor.doctor_id ? updatedDoctor : doc));
    setEditModalOpen(false);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        Врачи
      </Typography>
      <Button variant="contained" color="primary" sx={{ mb: 2 }} onClick={handleAddClick}>
        Добавить врача
      </Button>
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
                    {doctor.first_name} {doctor.last_name} {doctor.patronymic}
                  </Typography>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    {doctor.specialization_name || 'Специальность не указана'}
                  </Typography>
                  <Divider sx={{ my: 1.5 }} />
                  <Typography variant="body2" component="div" gutterBottom>
                    <strong>Опыт работы:</strong> {doctor.experience_years} {doctor.experience_years >= 5 ? 'лет' : doctor.experience_years === 1 ? 'год' : 'года'}
                  </Typography>
                  <Typography variant="body2" component="div" gutterBottom>
                    <strong>Образование:</strong> {doctor.education || 'Не указано'}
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
                    color="primary"
                    onClick={() => handleEditClick(doctor)}
                  >
                    Редактировать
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
                {doctorDetails.first_name} {doctorDetails.last_name} {doctorDetails.patronymic}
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
              <Typography variant="body2" gutterBottom>
                <strong>Адрес:</strong> {doctorDetails.address || 'Не указан'}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Пол:</strong> {doctorDetails.gender === 'male' ? 'Мужской' : doctorDetails.gender === 'female' ? 'Женский' : doctorDetails.gender || 'Не указан'}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Дата рождения:</strong> {doctorDetails.birth_date ? new Date(doctorDetails.birth_date).toLocaleDateString() : 'Не указана'}
              </Typography>
              {doctorDetails.services && (
                <>
                  <Typography variant="body2" sx={{ mt: 2 }}><strong>Оказываемые услуги:</strong></Typography>
                  <ul style={{ marginTop: 0 }}>
                    {(Array.isArray(doctorDetails.services)
                      ? doctorDetails.services
                      : (doctorDetails.services
                          ? doctorDetails.services.split(',').map(s => s.trim()).filter(Boolean)
                          : [])
                    ).map((service, idx) => (
                      <li key={idx}><Typography variant="body2">{service}</Typography></li>
                    ))}
                  </ul>
                </>
              )}
              <Divider sx={{ my: 2 }} />
              <Typography variant="body2" gutterBottom>
                <strong>Email:</strong> {doctorDetails.email || 'Не указан'}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Телефон:</strong> {doctorDetails.phone || 'Не указан'}
              </Typography>
              <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  onClick={handleCloseDoctorModal}
                >
                  Закрыть
                </Button>
              </Box>
            </>
          ) : null}
        </Box>
      </Modal>
      <AddDoctorComp
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSuccess={handleAddSuccess}
        mode="add"
      />
      <AddDoctorComp
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onSuccess={handleEditSuccess}
        mode="edit"
        doctorData={editDoctor}
      />
    </Container>
  );
}
