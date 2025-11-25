import React from 'react';
import { Paper, Grid, FormControl, InputLabel, Select, MenuItem, TextField } from '@mui/material';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ru } from 'date-fns/locale';

const AppointmentFilters = ({ 
  activeTab = 0, 
  selectedDate, 
  onDateChange, 
  selectedDoctor = '', 
  onDoctorChange, 
  doctors = [] 
}) => {
  return (
    <Paper sx={{ p: 2, mb: 3 }}>
      <Grid container spacing={2} alignItems="center">
        {activeTab === 0 && (
          <Grid item xs={12} md={6}>
            <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ru}>
              <DatePicker
                label="Дата"
                value={selectedDate}
                onChange={onDateChange}
                renderInput={(params) => <TextField {...params} fullWidth />}
              />
            </LocalizationProvider>
          </Grid>
        )}
        <Grid item xs={12} md={activeTab === 0 ? 6 : 12}>
          <FormControl fullWidth>
            <InputLabel id="doctor-filter-label">Врач</InputLabel>
            <Select
              labelId="doctor-filter-label"
              value={selectedDoctor}
              label="Врач"
              onChange={onDoctorChange}
            >
              <MenuItem key="all-doctors" value="">Все врачи</MenuItem>
              {doctors.map((doctor, idx) => (
                <MenuItem 
                  key={String(doctor.user_id ?? doctor.doctor_id ?? idx)} 
                  value={String(doctor.user_id ?? doctor.doctor_id ?? '')}
                >
                  {doctor.full_name} ({doctor.specialization_name || '—'})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
      </Grid>
    </Paper>
  );
};

export default AppointmentFilters; 