import React from 'react';
import { Grid, Card, CardHeader, CardContent, Typography, Avatar, Alert } from '@mui/material';

// Универсальная функция для получения id
const getId = (obj, idx) => obj.id ?? obj.pk ?? obj.uuid ?? obj.doctor_id ?? obj.user_id ?? idx;

const DoctorList = ({ doctors, selectedDoctor, setSelectedDoctor }) => {
  if (!doctors.length) {
    return <Alert severity="info">По заданным критериям врачи не найдены</Alert>;
  }

  return (
    <Grid container spacing={2}>
      {doctors.map((doctor, idx) => {
        const doctorId = getId(doctor, idx);
        const isSelected = selectedDoctor && (
          doctorId === getId(selectedDoctor) || 
          doctorId === selectedDoctor.id || 
          doctorId === selectedDoctor.user_id
        );
        
        return (
          <Grid item xs={12} sm={6} md={4} key={doctorId}>
            <Card 
              sx={{ 
                cursor: 'pointer',
                border: isSelected ? '2px solid' : 'none',
                borderColor: 'primary.main',
                transition: 'all 0.2s',
                '&:hover': {
                  boxShadow: 3,
                  transform: 'translateY(-2px)'
                }
              }}
              elevation={isSelected ? 6 : 1}
              onClick={() => setSelectedDoctor(doctor)}
            >
              <CardHeader
                avatar={
                  <Avatar sx={{ bgcolor: isSelected ? 'primary.main' : '#03a9f4' }}>
                    {
                      (() => {
                        if (!doctor.full_name) return 'D';
                        const parts = doctor.full_name.trim().split(' ');
                        const first = parts[0]?.[0] || '';
                        const second = parts[1]?.[0] || '';
                        return (first + second) || 'D';
                      })()
                    }
                  </Avatar>
                }
                title={`${doctor.full_name || ''}`.trim() || 'Имя не указано'}
                subheader={doctor.specialization_name || 'Специальность не указана'}
              />
              <CardContent>
                <Typography variant="body2" color="text.secondary">
                  {doctor.department_name || 'Отделение не указано'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        );
      })}
    </Grid>
  );
};

export default DoctorList; 