import React, { useState } from 'react';
import { Table, TableHead, TableBody, TableRow, TableCell, IconButton, Typography, Tooltip, TablePagination } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

const AppointmentList = ({ appointments, onSelect }) => {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  if (!appointments || appointments.length === 0) {
    return <Typography color="text.secondary">Записи на приём отсутствуют</Typography>;
  }

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const paginated = appointments.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  // Вспомогательная функция для ФИО врача
  const getDoctorFio = (app) => {
    if (app.doctor_details) {
      return `${app.doctor_details.last_name || ''} ${app.doctor_details.first_name || ''} ${app.doctor_details.patronymic || ''}`.trim() || '—';
    }
    if (app.doctor_name) return app.doctor_name;
    return '—';
  };

  // Вспомогательная функция для специальности
  const getDoctorSpecialty = (app) => {
    if (app.doctor_details && app.doctor_details.specialization) {
      return app.doctor_details.specialization;
    }
    if (app.doctor_specialty) return app.doctor_specialty;
    return '—';
  };

  // Форматирование даты и времени
  const formatDateTime = (dateTimeStr) => {
    if (!dateTimeStr) return '—';
    try {
      const date = new Date(dateTimeStr);
      return format(date, 'dd.MM.yyyy HH:mm', { locale: ru });
    } catch {
      return dateTimeStr;
    }
  };

  return (
    <>
      <Table sx={{ minWidth: 900 }}>
        <TableHead>
          <TableRow>
            <TableCell>Дата и время</TableCell>
            <TableCell>Врач</TableCell>
            <TableCell>Специальность</TableCell>
            <TableCell>Тип приёма</TableCell>
            <TableCell>Причина</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {paginated.map(app => (
            <TableRow key={app.id || app.appointment_id} hover sx={{ transition: 'background 0.2s' }}>
              <TableCell>{formatDateTime(app.dateTime || app.appointment_time || app.date)}</TableCell>
              <TableCell>{getDoctorFio(app)}</TableCell>
              <TableCell>{getDoctorSpecialty(app)}</TableCell>
              <TableCell>{app.appointment_type_name || app.type || (app.appointment_type?.name) || '—'}</TableCell>
              <TableCell>{app.reason || app.reason_for_visit || '—'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <TablePagination
        component="div"
        count={appointments.length}
        page={page}
        onPageChange={handleChangePage}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        rowsPerPageOptions={[5, 10, 20]}
        labelRowsPerPage="Записей на странице:"
      />
    </>
  );
};

export default AppointmentList; 