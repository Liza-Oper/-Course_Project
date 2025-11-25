import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Box,
  CircularProgress,
  Tabs,
  Tab,
  Alert,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useMediaQuery,
  useTheme,
  Card,
  CardContent,
  Grid
} from '@mui/material';
import TablePagination from '@mui/material/TablePagination';
import EventNoteIcon from '@mui/icons-material/EventNote';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import HistoryIcon from '@mui/icons-material/History';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAppointment } from '../../context/AppointmentContext';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

/**
 * Компонент для отображения записей пациента, адаптированный для мобильных устройств
 */
const PatientAppointments = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [appointments, setAppointments] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { fetchMyAppointments } = useAppointment();
  const navigate = useNavigate();
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        setLoading(true);
        const offset = page * rowsPerPage;
        let params = { limit: rowsPerPage, offset };
        let data, dataToday, dataFuture;

        if (activeTab === 0) {
          params.time_filter = 'today';
          dataToday = await fetchMyAppointments(params);
          params.time_filter = 'future';
          dataFuture = await fetchMyAppointments(params);
          const all = [...(dataToday.results || []), ...(dataFuture.results || [])];
          const unique = Array.from(new Map(all.map(a => [a.appointment_id || a.id, a])).values());
          setAppointments(unique);
          setCount((dataToday.count || 0) + (dataFuture.count || 0));
          return;
        }

        switch (activeTab) {
          case 1:
            params.time_filter = 'past';
            break;
          case 2:
            params.time_filter = 'all'; params.status = 'cancelled';
            break;
          case 3:
            params.time_filter = 'all'; params.status = 'pending';
            break;
          default:
            params.time_filter = 'all';
        }

        data = await fetchMyAppointments(params);
        setAppointments(data.results || []);
        setCount(data.count || 0);
      } catch (err) {
        console.error('Ошибка при загрузке записей:', err);
        setError('Не удалось загрузить записи. Попробуйте позже.');
      } finally {
        setLoading(false);
      }
    };

    fetchAppointments();
  }, [fetchMyAppointments, page, rowsPerPage, activeTab]);

  const handleTabChange = (_, newVal) => {
    setActiveTab(newVal);
    setPage(0);
  };
  const handleCreate = () => navigate('/patient-appointment');
  const filtered = () => {
    switch (activeTab) {
      case 0: return appointments.filter(a => a.status === 'scheduled');
      case 1: return appointments.filter(a => ['attended','noshow'].includes(a.status));
      case 2: return appointments.filter(a => a.status === 'cancelled');
      case 3: return appointments.filter(a => a.status === 'pending');
      default: return appointments;
    }
  };
  const statusColor = s => ({
    pending: 'warning', scheduled: 'info',
    attended: 'success', cancelled: 'error', noshow: 'error'
  }[s] || 'default');
  const statusText = s => ({
    pending: 'На рассмотрении', scheduled: 'Подтвержден',
    attended: 'Завершен', cancelled: 'Отменен', noshow: 'Неявка'
  }[s] || 'Неизвестно');
  const fmt = str => {
    try {
      return format(new Date(str), 'dd MMMM yyyy, HH:mm', { locale: ru });
    } catch { return str; }
  };
  const changePage = (_, p) => setPage(p);
  const changeRows = e => {
    setRowsPerPage(+e.target.value);
    setPage(0);
  };

  const renderMobileCard = appt => (
    <Card key={appt.appointment_id || appt.id} sx={{ mb: 2, boxShadow: 2 }}>
      <CardContent>
        <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
          {fmt(appt.appointment_time)}
        </Typography>
        <Typography variant="body2"><strong>Врач:</strong> {appt.doctor_details
          ? `${appt.doctor_details.last_name} ${appt.doctor_details.first_name}`
          : '—'}</Typography>
        <Typography variant="body2"><strong>Спец.:</strong> {appt.doctor_details?.specialization || '—'}</Typography>
        <Box sx={{ my: 1 }}>
          <Chip label={statusText(appt.status)} color={statusColor(appt.status)} size="small" />
        </Box>
        <Button variant="outlined" size="small" fullWidth onClick={() => setSelectedAppointment(appt)}>
          Подробнее
        </Button>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4, px: isMobile ? 1 : 2 }}>
      <Box sx={{
        display: 'flex', flexDirection: isMobile ? 'column' : 'row',
        justifyContent: 'space-between', alignItems: 'center', mb: 3, gap: 2
      }}>
        <Typography variant={isMobile ? 'h5' : 'h4'}>Мои записи на приём</Typography>
        <Button
          variant="contained"
          startIcon={<EventNoteIcon />}
          fullWidth={isMobile}
          size={isMobile ? 'medium' : 'large'}
          onClick={handleCreate}
        >
          Записаться
        </Button>
      </Box>

      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          variant={isMobile ? 'scrollable' : 'fullWidth'}
          scrollButtons={isMobile ? 'auto' : false}
        >
          <Tab icon={!isMobile && <CalendarTodayIcon />} label="Предстоящие" />
          <Tab icon={!isMobile && <HistoryIcon />} label="История" />
          <Tab icon={!isMobile && <HistoryIcon />} label="Отменённые" />
          <Tab icon={!isMobile && <HistoryIcon />} label="На рассмотрении" />
        </Tabs>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: isMobile ? 1 : 2 }}>
        {filtered().length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 5 }}>
            <Typography variant="h6" color="textSecondary">
              {activeTab === 0 ? 'Нет предстоящих' :
               activeTab === 1 ? 'Нет истории' :
               activeTab === 2 ? 'Нет отменённых' :
               'Нет заявок'}
            </Typography>
            {activeTab === 0 && (
              <Button
                variant="outlined"
                startIcon={<EventNoteIcon />}
                onClick={handleCreate}
                sx={{ mt: 2 }}
                fullWidth={isMobile}
              >
                Записаться
              </Button>
            )}
          </Box>
        ) : isMobile ? (
          filtered().map(renderMobileCard)
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Дата и время</TableCell>
                  <TableCell>Врач</TableCell>
                  <TableCell>Спец.</TableCell>
                  <TableCell>Тип приёма</TableCell>
                  {activeTab !== 2 && <TableCell>Статус</TableCell>}
                  <TableCell>Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered().map(appt => (
                  <TableRow key={appt.appointment_id || appt.id}>
                    <TableCell>{fmt(appt.appointment_time)}</TableCell>
                    <TableCell>
                      {appt.doctor_details
                        ? `${appt.doctor_details.last_name} ${appt.doctor_details.first_name}`
                        : '—'}
                    </TableCell>
                    <TableCell>{appt.doctor_details?.specialization || '—'}</TableCell>
                    <TableCell>{appt.appointment_type_name || appt.appointment_type?.name || '—'}</TableCell>
                    {activeTab !== 2 && (
                      <TableCell>
                        <Chip label={statusText(appt.status)} color={statusColor(appt.status)} />
                      </TableCell>
                    )}
                    <TableCell>
                      <Button size="small" variant="outlined" onClick={() => setSelectedAppointment(appt)}>
                        Подробнее
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <TablePagination
          rowsPerPageOptions={isMobile ? [5, 10] : [5, 10, 25, 50]}
          component="div"
          count={count}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={changePage}
          onRowsPerPageChange={changeRows}
          labelRowsPerPage={isMobile ? '' : 'Строк на странице:'}
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} из ${count}`}
        />
      </Paper>

      <Dialog
        open={!!selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
        fullScreen={isMobile}
        fullWidth
      >
        <DialogTitle>Детали приёма</DialogTitle>
        <DialogContent dividers>
          {selectedAppointment && (
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Typography><strong>Дата и время:</strong> {fmt(selectedAppointment.appointment_time)}</Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography><strong>Врач:</strong> {selectedAppointment.doctor_details
                  ? `${selectedAppointment.doctor_details.last_name} ${selectedAppointment.doctor_details.first_name}`
                  : '—'}
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography><strong>Статус:</strong> {statusText(selectedAppointment.status)}</Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography><strong>Тип приёма:</strong> {selectedAppointment.appointment_type_name || selectedAppointment.appointment_type?.name || '—'}</Typography>
              </Grid>
              {/* Добавьте здесь любые дополнительные поля */}
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedAppointment(null)}>Закрыть</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default PatientAppointments;
