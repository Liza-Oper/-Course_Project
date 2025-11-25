import React from 'react';
import { Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, Alert } from '@mui/material';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

const getStatusColor = (status) => {
  switch (status) {
    case 'Запись': return { color: 'primary', variant: 'outlined' };
    case 'Свободно': return { color: 'success', variant: 'outlined' };
    case 'Обеденный перерыв': return { color: 'warning', variant: 'outlined' };
    case 'В ожидании': return { color: 'info', variant: 'outlined' };
    case 'Принят': return { color: 'success', variant: 'outlined' };
    case 'Отменен': return { color: 'error', variant: 'outlined' };
    case 'Не явился': return { color: 'warning', variant: 'outlined' };
    default: return { color: 'default', variant: 'outlined' };
  }
};

const DaySchedule = ({ daySchedule, selectedDate, setViewMode }) => {
  const formatDate = (date) => date?.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  const formatDayOfWeek = (date) => date?.toLocaleDateString('ru-RU', { weekday: 'short' });

  return (
    <>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6">
          Расписание на {formatDate(selectedDate)} ({formatDayOfWeek(selectedDate)})
        </Typography>
        <Button variant="outlined" onClick={() => setViewMode('week')}>
          К недельному расписанию
        </Button>
      </Box>
      {daySchedule.length === 0 ? (
        <Alert severity="info">
          Выходной день. Приемы не запланированы.
        </Alert>
      ) : (
        <TableContainer>
          <Table sx={{ minWidth: 650 }}>
            <TableHead>
              <TableRow>
                <TableCell>Время</TableCell>
                <TableCell>Статус</TableCell>
                <TableCell>Пациент</TableCell>
                <TableCell>Тип приема</TableCell>
                <TableCell>Причина визита</TableCell>
                <TableCell>Статус приема</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {daySchedule.map((slot, index) => {
                const statusStyle = getStatusColor(slot.status);
                const appointmentStatusStyle = slot.appointmentStatus ? getStatusColor(slot.appointmentStatus) : null;
                return (
                  <TableRow key={index} hover>
                    <TableCell>{slot.time}</TableCell>
                    <TableCell>
                      <Chip
                        label={slot.status}
                        color={statusStyle.color}
                        variant={statusStyle.variant}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{slot.patient || '—'}</TableCell>
                    <TableCell>{slot.appointmentType || '—'}</TableCell>
                    <TableCell>{slot.visitReason || '—'}</TableCell>
                    <TableCell>
                      {slot.appointmentStatus ? (
                        <Chip
                          label={slot.appointmentStatus}
                          color={appointmentStatusStyle.color}
                          variant={appointmentStatusStyle.variant}
                          size="small"
                        />
                      ) : '—'}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </>
  );
};

export default DaySchedule; 