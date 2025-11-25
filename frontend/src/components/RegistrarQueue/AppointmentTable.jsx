import React, { memo } from 'react';
import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Box,
  Button,
  Typography,
  Chip,
  IconButton,
  Tooltip,
  TablePagination,
  TableSortLabel
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import EditIcon from '@mui/icons-material/Edit';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import { formatTime } from '../../utils/date';

// Функция получения текстового представления статуса записи
const getAppointmentStatus = (status) => {
  switch (status) {
    case 'scheduled': return 'Подтвержден';
    case 'attended': return 'Завершен';
    case 'cancelled': return 'Отменен';
    case 'pending': return 'Ожидает подтверждения';
    default: return status;
  }
};

// Получение цвета статуса записи
const getStatusColor = (status) => {
  switch (status) {
    case 'scheduled': return 'primary';
    case 'attended': return 'success';
    case 'cancelled': return 'error';
    case 'pending': return 'warning';
    default: return 'default';
  }
};

const AppointmentTable = ({ 
  appointments = [],
  activeTab = 0,
  getDoctorInfo,
  onViewPatient,
  onEditAppointment,
  onDetailsClick,
  onSavePdf,
  order = 'asc',
  orderBy = 'appointment_time',
  page = 0,
  rowsPerPage = 10,
  onRequestSort,
  onChangePage,
  onChangeRowsPerPage
}) => {
  const theme = useTheme();
  // Заголовки столбцов
  const headCells = [
    { id: 'appointment_time', label: 'Дата и время' },
    { id: 'patient', label: 'Пациент' },
    { id: 'doctor', label: 'Врач' },
    { id: 'specialty', label: 'Специальность' },
    { id: 'appointment_type_name', label: 'Тип приема' },
    ...((activeTab !== 2) ? [{ id: 'status', label: 'Статус' }] : []),
    { id: 'actions', label: 'Действия' }
  ];

  // Сортировка данных
  const sortedAppointments = [...appointments].sort((a, b) => {
    let aValue = a[orderBy];
    let bValue = b[orderBy];
    if (orderBy === 'appointment_time') {
      aValue = new Date(aValue);
      bValue = new Date(bValue);
    } else {
      aValue = (aValue || '').toString().toLowerCase();
      bValue = (bValue || '').toString().toLowerCase();
    }
    if (order === 'asc') {
      return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
    } else {
      return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
    }
  });

  // Пагинация
  const paginatedAppointments = sortedAppointments.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const handleSortRequest = (property) => {
    onRequestSort(property);
  };

  return (
    <Paper sx={{ mb: 3 }}>
      <TableContainer component={Paper} sx={{ background: theme.palette.background.paper }}>
        <Table sx={{ minWidth: 650, width: '100%' }} aria-label="таблица записей">
          <TableHead>
            <TableRow>
              {headCells.map((headCell) => (
                <TableCell
                  key={headCell.id}
                  align={headCell.id === 'actions' ? 'center' : 'left'}
                  sortDirection={orderBy === headCell.id ? order : false}
                  sx={{
                    borderBottom: `2px solid ${theme.palette.divider}`,
                    color: theme.palette.text.primary,
                    background: theme.palette.mode === 'light' ? theme.palette.grey[100] : theme.palette.background.default,
                    fontWeight: 600,
                    fontSize: '1rem',
                    letterSpacing: 0.5,
                  }}
                >
                  {headCell.id !== 'actions' ? (
                    <TableSortLabel
                      active={orderBy === headCell.id}
                      direction={orderBy === headCell.id ? order : 'asc'}
                      onClick={() => handleSortRequest(headCell.id)}
                      sx={{
                        '&.MuiTableSortLabel-root': { color: theme.palette.text.primary },
                        '&.MuiTableSortLabel-root:hover': { color: theme.palette.text.secondary },
                        '&.MuiTableSortLabel-root.Mui-active': { color: theme.palette.text.primary },
                        '& .MuiTableSortLabel-icon': { color: `${theme.palette.text.primary} !important` },
                      }}
                    >
                      {headCell.label}
                    </TableSortLabel>
                  ) : (
                    headCell.label
                  )}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedAppointments.length > 0 ? (
              paginatedAppointments.map((appointment, idx) => {
                const { name: doctorName, specialty: doctorSpecialty } = getDoctorInfo(appointment);
                return (
                  <TableRow
                    key={appointment.appointment_id}
                    hover
                    sx={{
                      background: idx % 2 === 0
                        ? (theme.palette.mode === 'light' ? theme.palette.background.paper : theme.palette.background.default)
                        : (theme.palette.mode === 'light' ? theme.palette.grey[100] : theme.palette.action.hover),
                      '&:hover': { background: theme.palette.action.hover },
                      borderBottom: `1px solid ${theme.palette.divider}`,
                      transition: 'background 0.2s',
                    }}
                    onClick={() => onDetailsClick(appointment)}
                  >
                    <TableCell sx={{ borderBottom: `1px solid ${theme.palette.divider}`, color: theme.palette.text.primary }}>
                      {(() => {
                        const dt = new Date(appointment.appointment_time);
                        const dateStr = dt.toLocaleDateString('ru-RU');
                        const timeStr = dt.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
                        return `${dateStr}, ${timeStr}`;
                      })()}
                    </TableCell>
                    <TableCell sx={{ borderBottom: `1px solid ${theme.palette.divider}`, color: theme.palette.primary.main, fontWeight: 500 }}>
                      <Button
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewPatient(appointment.patient);
                        }}
                        sx={{ textAlign: 'left', textTransform: 'none', color: theme.palette.primary.main, fontWeight: 600, p: 0, minWidth: 0, '&:hover': { textDecoration: 'underline', background: 'transparent' } }}
                      >
                        {appointment.patient_last_name} {appointment.patient_first_name} {appointment.patient_patronymic || ''}
                      </Button>
                    </TableCell>
                    <TableCell sx={{ borderBottom: `1px solid ${theme.palette.divider}`, color: theme.palette.text.primary }}>{doctorName}</TableCell>
                    <TableCell sx={{ borderBottom: `1px solid ${theme.palette.divider}`, color: theme.palette.text.primary }}>{doctorSpecialty}</TableCell>
                    <TableCell sx={{ borderBottom: `1px solid ${theme.palette.divider}`, color: theme.palette.text.primary }}>{appointment.appointment_type_name || '—'}</TableCell>
                    {activeTab !== 2 && (
                      <TableCell sx={{ borderBottom: `1px solid ${theme.palette.divider}` }}>
                        <Chip
                          label={getAppointmentStatus(appointment.status)}
                          color={getStatusColor(appointment.status)}
                          size="small"
                          variant="outlined"
                          sx={{ fontWeight: 500 }}
                        />
                      </TableCell>
                    )}
                    <TableCell align="center" sx={{ borderBottom: `1px solid ${theme.palette.divider}` }}>
                      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                        <Button
                          variant="outlined"
                          size="small"
                          color="primary"
                          sx={{
                            minWidth: 0,
                            px: 2,
                            borderRadius: 2,
                            fontWeight: 600,
                            borderColor: theme.palette.primary.main,
                            color: theme.palette.primary.main,
                            '&:hover': {
                              background: theme.palette.primary.main,
                              color: theme.palette.primary.contrastText,
                              borderColor: theme.palette.primary.main,
                            },
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDetailsClick(appointment);
                          }}
                        >
                          Подробнее
                        </Button>
                        {activeTab !== 2 && (
                          <Tooltip title="Сохранить в PDF">
                            <IconButton
                              size="small"
                              color="secondary"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onSavePdf) onSavePdf(appointment);
                              }}
                            >
                              <PictureAsPdfIcon />
                            </IconButton>
                          </Tooltip>
                        )}
                        {['scheduled', 'pending'].includes(appointment.status) && (
                          <Tooltip title="Редактировать приём">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditAppointment(appointment);
                              }}
                            >
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={headCells.length} align="center">
                  <Typography variant="body1" sx={{ py: 2 }}>
                    Записи не найдены
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        rowsPerPageOptions={[5, 10, 25]}
        component="div"
        count={sortedAppointments.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={onChangePage}
        onRowsPerPageChange={onChangeRowsPerPage}
        labelRowsPerPage="Строк на странице:"
        labelDisplayedRows={({ from, to, count }) => `${from}-${to} из ${count}`}
      />
    </Paper>
  );
};

export default memo(AppointmentTable); 