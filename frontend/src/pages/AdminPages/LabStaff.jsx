import React, { useState, useEffect } from 'react';
import { Container, Typography, Grid, Card, CardContent, CardActions, Button, Divider, Modal, Box, CircularProgress, Alert } from '@mui/material';
import LabStaffFilters from '../../components/labstaff/LabStaffFilters';
import AddLabStaffComp from '../../components/labstaff/AddLabStaffComp';
import api from '../../services/api';

export default function LabStaff() {
  const [labStaff, setLabStaff] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [openModal, setOpenModal] = useState(false);
  const [selectedStaffId, setSelectedStaffId] = useState(null);
  const [staffDetails, setStaffDetails] = useState(null);
  const [staffDetailsLoading, setStaffDetailsLoading] = useState(false);
  const [staffDetailsError, setStaffDetailsError] = useState(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editStaff, setEditStaff] = useState(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [isFirstAdminLogin, setIsFirstAdminLogin] = useState(false);
  const [firstLoginInfoOpen, setFirstLoginInfoOpen] = useState(false);
  const [labStaffProfiles, setLabStaffProfiles] = useState({});

  useEffect(() => {
    const checkAdminFirstLogin = async () => {
      try {
        const { data } = await api.get('/api/accounts/admin/check-first-login/');
        if (data.is_first_login) {
          setIsFirstAdminLogin(true);
          setFirstLoginInfoOpen(true);
        }
      } catch (error) {
        console.error('Ошибка при проверке первого входа:', error);
      }
    };
    
    checkAdminFirstLogin();
  }, []);
  
  const fetchLabStaff = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/api/accounts/staff-users/', {
        params: {
          role: 'lab_staff'
        }
      });
      let staffList = [];
      if (Array.isArray(data)) {
        staffList = data.filter(user => user.role === 'lab_staff');
      } else if (data && data.results && Array.isArray(data.results)) {
        staffList = data.results.filter(user => user.role === 'lab_staff');
      }
      setLabStaff(staffList);
      await fetchLabStaffProfiles(staffList);
    } catch (err) {
      console.error('Ошибка при загрузке лаборантов:', err);
      setError('Не удалось загрузить список лаборантов');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLabStaff();
  }, []);

  const fetchLabStaffProfiles = async (staffList) => {
    try {
      const { data } = await api.get('/api/accounts/lab-staff/');
      
      const profilesArr = Array.isArray(data) ? data : (Array.isArray(data.results) ? data.results : []);
      const profilesMap = {};
      profilesArr.forEach(profile => {
        if (profile.user) {
          profilesMap[profile.user] = profile;
        }
      });
      
      setLabStaffProfiles(profilesMap);
    } catch (err) {
      console.error('Ошибка при загрузке профилей лаборантов:', err);
    }
  };

  const getExperienceYears = (staff) => {
    if (labStaffProfiles[staff.user_id]) {
      return labStaffProfiles[staff.user_id].experience_years;
    }
    return staff.experience_years || 0;
  };

  const getEducation = (staff) => {
    if (labStaffProfiles[staff.user_id]) {
      return labStaffProfiles[staff.user_id].education;
    }
    return staff.education || '';
  };

  const getAdditionalInfo = (staff) => {
    if (labStaffProfiles[staff.user_id]) {
      return labStaffProfiles[staff.user_id].additional_info;
    }
    return staff.additional_info || '';
  };

  const handleLabStaffLoaded = async (staffData) => {
    setLabStaff(staffData);
    await fetchLabStaffProfiles(staffData);
  };

  const handleOpenStaffModal = async (staffId) => {
    setSelectedStaffId(staffId);
    setOpenModal(true);
    setStaffDetailsLoading(true);
    setStaffDetailsError(null);
    try {
      const { data: userData } = await api.get(`/api/accounts/staff-users/${staffId}/`);
      
      let profileData = {};
      try {
        const { data } = await api.get(`/api/accounts/lab-staff/${staffId}/`);
        profileData = data;
      } catch (profileError) {
        console.error('Ошибка при загрузке профиля лаборанта:', profileError);
        profileData = labStaffProfiles[staffId] || {};
      }

      const combinedData = {
        ...userData,
        experience_years: profileData.experience_years || userData.experience_years || 0,
        education: profileData.education || userData.education || '',
        additional_info: profileData.additional_info || userData.additional_info || ''
      };

      setStaffDetails(combinedData);
    } catch (error) {
      console.error('Ошибка при загрузке данных лаборанта:', error);
      setStaffDetailsError('Ошибка при загрузке информации о лаборанте');
    } finally {
      setStaffDetailsLoading(false);
    }
  };

  const handleCloseStaffModal = () => {
    setOpenModal(false);
    setStaffDetails(null);
    setSelectedStaffId(null);
    setStaffDetailsError(null);
  };

  const handleEditClick = async (staff) => {
    try {
      const { data: userData } = await api.get(`/api/accounts/staff-users/${staff.user_id}/`);
      
      let profileData = {};
      try {
        const { data } = await api.get(`/api/accounts/lab-staff/${staff.user_id}/`);
        profileData = data;
      } catch (profileError) {
        console.error('Ошибка при загрузке профиля лаборанта:', profileError);
        profileData = labStaffProfiles[staff.user_id] || {};
      }

      const combinedData = {
        ...userData,
        experience_years: profileData.experience_years || userData.experience_years || 0,
        education: profileData.education || userData.education || '',
        additional_info: profileData.additional_info || userData.additional_info || ''
      };

      setEditStaff(combinedData);
      setEditModalOpen(true);
    } catch (error) {
      console.error('Ошибка при загрузке данных лаборанта:', error);
    }
  };

  const handleAddClick = () => {
    setAddModalOpen(true);
  };

  const handleAddSuccess = async () => {
    await fetchLabStaff();
  };

  const handleEditSuccess = async (updatedStaff) => {
    setLabStaff((prev) => prev.map((staff) => staff.user_id === updatedStaff.user_id ? updatedStaff : staff));
    await fetchLabStaffProfiles([...labStaff.filter(staff => staff.user_id !== updatedStaff.user_id), updatedStaff]);
    setEditModalOpen(false);
  };

  const handleCloseFirstLoginInfo = () => {
    setFirstLoginInfoOpen(false);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {isFirstAdminLogin && firstLoginInfoOpen && (
        <Alert 
          severity="info" 
          sx={{ mb: 3 }}
          onClose={handleCloseFirstLoginInfo}
        >
          Добро пожаловать в систему! Это ваш первый вход в качестве администратора. Рекомендуем обновить профиль и пароль в личном кабинете.
        </Alert>
      )}
      
      <Typography variant="h4" gutterBottom>
        Лаборанты
      </Typography>
      <Button variant="contained" color="primary" sx={{ mb: 2 }} onClick={handleAddClick}>
        Добавить лаборанта
      </Button>
      <LabStaffFilters 
        onLabStaffLoaded={handleLabStaffLoaded}
        compact={false}
      />
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={3}>
          {labStaff.length > 0 ? (
            labStaff.map(staff => (
              <Grid item key={staff.user_id || staff.user || staff.email} xs={12} sm={6} md={4}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Typography variant="h6" component="div" gutterBottom>
                      {staff.last_name} {staff.first_name} {staff.patronymic}
                    </Typography>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Сотрудник лаборатории
                    </Typography>
                    <Divider sx={{ my: 1.5 }} />
                    <Typography variant="body2" component="div" gutterBottom>
                      <strong>Опыт работы:</strong> {getExperienceYears(staff)} {getExperienceYears(staff) >= 5 ? 'лет' : getExperienceYears(staff) === 1 ? 'год' : 'года'}
                    </Typography>
                    <Typography variant="body2" component="div" gutterBottom>
                      <strong>Образование:</strong> {getEducation(staff)}
                    </Typography>
                  </CardContent>
                  <CardActions sx={{ p: 2, pt: 0, justifyContent: 'space-between' }}>
                    <Button 
                      size="small" 
                      variant="outlined"
                      onClick={() => handleOpenStaffModal(staff.user_id || staff.user)}
                    >
                      Подробнее
                    </Button>
                    <Button 
                      size="small" 
                      variant="contained"
                      color="primary"
                      onClick={() => handleEditClick(staff)}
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
                Нет данных о лаборантах
              </Typography>
            </Grid>
          )}
        </Grid>
      )}
      
      <Modal
        open={openModal}
        onClose={handleCloseStaffModal}
        aria-labelledby="staff-detail-modal-title"
        aria-describedby="staff-detail-modal-description"
      >
        <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: { xs: '95vw', md: 700 }, bgcolor: 'background.paper', boxShadow: 24, borderRadius: 2, p: 3, maxHeight: '90vh', overflowY: 'auto' }}>
          {staffDetailsLoading ? (
            <Box sx={{ textAlign: 'center', py: 5 }}>
              <CircularProgress />
              <Typography sx={{ mt: 2 }}>Загрузка информации о лаборанте...</Typography>
            </Box>
          ) : staffDetailsError ? (
            <Alert severity="error">{staffDetailsError}</Alert>
          ) : staffDetails ? (
            <>
              <Typography id="staff-detail-modal-title" variant="h5" gutterBottom>
                {staffDetails.last_name} {staffDetails.first_name} {staffDetails.patronymic}
              </Typography>
              <Typography variant="subtitle1" color="primary" gutterBottom>
                Сотрудник лаборатории
              </Typography>
              <Divider sx={{ my: 2 }} />
              <Typography variant="body2" gutterBottom>
                <strong>Опыт работы:</strong> {staffDetails.experience_years} {staffDetails.experience_years >= 5 ? 'лет' : staffDetails.experience_years === 1 ? 'год' : 'года'}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Образование:</strong> {staffDetails.education || 'Не указано'}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Дополнительная информация:</strong> {staffDetails.additional_info || 'Не указано'}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Адрес:</strong> {staffDetails.address || 'Не указан'}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Пол:</strong> {staffDetails.gender === 'male' ? 'Мужской' : staffDetails.gender === 'female' ? 'Женский' : staffDetails.gender || 'Не указан'}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Дата рождения:</strong> {staffDetails.birth_date ? new Date(staffDetails.birth_date).toLocaleDateString() : 'Не указана'}
              </Typography>
              <Divider sx={{ my: 2 }} />
              <Typography variant="body2" gutterBottom>
                <strong>Email:</strong> {staffDetails.email || 'Не указан'}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Телефон:</strong> {staffDetails.phone || 'Не указан'}
              </Typography>
              <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  onClick={handleCloseStaffModal}
                >
                  Закрыть
                </Button>
              </Box>
            </>
          ) : null}
        </Box>
      </Modal>
      <AddLabStaffComp
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSuccess={handleAddSuccess}
        mode="add"
      />
      <AddLabStaffComp
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onSuccess={handleEditSuccess}
        mode="edit"
        labStaffData={editStaff}
      />
    </Container>
  );
}
