import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Container,
  Typography,
  Paper,
  Box,
  CircularProgress,
  Button,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Checkbox, TextField, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, Tooltip
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import WarningIcon from '@mui/icons-material/Warning';
import DocAndRegAppointmentService from '../services/for_appointments/DoctorAndRegister';
import { useAuth } from '../context/AuthContext';

const WEEKDAYS = [
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
  'Воскресенье',
];

const defaultWorkTimes = WEEKDAYS.map((day, idx) => ({
  day_of_week: idx,
  day_name: day,
  is_working: idx < 5,
  start_time: '09:00',
  end_time: '17:00',
}));

const BLACKOUT_TYPES = [
  { value: 'vacation', label: 'Отпуск' },
  { value: 'sick_leave', label: 'Больничный' },
  { value: 'holiday', label: 'Выходной' },
];

// Универсальный хук для загрузки и обновления сущностей
const useEntity = (fetchFn, doctorId, deps = []) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchFn(doctorId);
      setData(Array.isArray(res) ? res : (res.results || []));
      setError(null);
    } catch (e) {
      setError(e.message || 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  }, [fetchFn, doctorId, ...deps]);

  useEffect(() => {
    if (doctorId) load();
    else setLoading(false);
  }, [doctorId, load]);

  return [data, setData, loading, error, load];
};

const Schedule = () => {
  const { currentUser } = useAuth();
  const doctorId = currentUser?.doctor_id;

  const [workTimes, setWorkTimes] = useState(defaultWorkTimes);
  const [workTimesLoading, setWorkTimesLoading] = useState(true);

  const [breaks, setBreaks, breaksLoading, breaksError, reloadBreaks] = useEntity(DocAndRegAppointmentService.getBreaks, doctorId);
  const [blackouts, setBlackouts, blackoutsLoading, blackoutsError, reloadBlackouts] = useEntity(DocAndRegAppointmentService.getBlackouts, doctorId);
  const [urgentAppointments, setUrgentAppointments, urgentLoading, urgentError, reloadUrgent] = useEntity(DocAndRegAppointmentService.getUrgentAppointments, doctorId);

  const [error, setError] = useState(null);

  // Диалоги
  const [editBreak, setEditBreak] = useState(null);
  const [breakDialogOpen, setBreakDialogOpen] = useState(false);
  const [editBlackout, setEditBlackout] = useState(null);
  const [blackoutDialogOpen, setBlackoutDialogOpen] = useState(false);
  const [editUrgent, setEditUrgent] = useState(null);
  const [urgentDialogOpen, setUrgentDialogOpen] = useState(false);

  // Загрузка рабочих дней
  useEffect(() => {
    const fetchWorkTimes = async () => {
      setWorkTimesLoading(true);
      try {
        if (!doctorId) {
          setError('Профиль врача не найден или doctor_id отсутствует');
          setWorkTimesLoading(false);
          return;
        }
        const wt = await DocAndRegAppointmentService.getDoctorWorkTimes(doctorId);
        setWorkTimes(wt.length ? wt : defaultWorkTimes);
        setError(null);
      } catch (err) {
        setError('Ошибка при загрузке расписания');
      } finally {
        setWorkTimesLoading(false);
      }
    };
    if (doctorId) fetchWorkTimes();
    else setWorkTimesLoading(false);
  }, [doctorId]);

  // Универсальный обработчик изменения поля массива по индексу
  const handleArrayFieldChange = useCallback((setter) => (idx, field, value) => {
    setter(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  }, []);

  const handleWorkDayChange = useCallback(idx => {
    setWorkTimes(prev => prev.map((w, i) => i === idx ? { ...w, is_working: !w.is_working } : w));
  }, []);

  const handleTimeChange = handleArrayFieldChange(setWorkTimes);

  const handleSaveSchedule = useCallback(async () => {
    try {
      setWorkTimesLoading(true);
      await DocAndRegAppointmentService.updateDoctorSchedule(doctorId, {
        work_times: workTimes,
        breaks,
        blackouts,
        urgentAppointments
      });
      setError(null);
    } catch {
      setError('Ошибка при сохранении расписания');
    } finally {
      setWorkTimesLoading(false);
    }
  }, [currentUser, workTimes, breaks, blackouts, urgentAppointments, doctorId]);

  // --- CRUD-обработчики для сущностей ---
  // Универсальный диалоговый обработчик
  const openDialog = (setEdit, setOpen, initial) => {
    setEdit(initial);
    setOpen(true);
  };

  // Перерывы
  const handleAddBreak = useCallback(() => openDialog(setEditBreak, setBreakDialogOpen, { day_of_week: 0, start_time: '13:00', end_time: '14:00', description: '' }), []);
  const handleEditBreak = useCallback(idx => openDialog(setEditBreak, setBreakDialogOpen, { day_of_week: breaks[idx]?.day_of_week ?? 0, start_time: breaks[idx]?.start_time ?? '13:00', end_time: breaks[idx]?.end_time ?? '14:00', description: breaks[idx]?.description ?? '', idx }), [breaks]);
  const handleDeleteBreak = useCallback(async idx => {
    try {
      await DocAndRegAppointmentService.deleteBreak(breaks[idx].break_id);
      reloadBreaks();
    } catch {
      setError('Ошибка при удалении перерыва');
    }
  }, [breaks, reloadBreaks]);
  const handleBreakDialogSave = useCallback(async () => {
    try {
      if (editBreak.idx !== undefined && breaks[editBreak.idx]?.break_id) {
        await DocAndRegAppointmentService.updateBreak(breaks[editBreak.idx].break_id, {
          doctor_id: doctorId,
          day_of_week: editBreak.day_of_week,
          start_time: editBreak.start_time,
          end_time: editBreak.end_time,
          description: editBreak.description,
        });
      } else {
        await DocAndRegAppointmentService.createBreak({
          doctor_id: doctorId,
          day_of_week: editBreak.day_of_week,
          start_time: editBreak.start_time,
          end_time: editBreak.end_time,
          description: editBreak.description,
        });
      }
      reloadBreaks();
      setBreakDialogOpen(false);
      setEditBreak(null);
    } catch {
      setError('Ошибка при сохранении перерыва');
    }
  }, [editBreak, breaks, doctorId, reloadBreaks]);

  // Blackouts
  const handleAddBlackout = useCallback(() => openDialog(setEditBlackout, setBlackoutDialogOpen, { date: '', blackout_type: 'vacation', description: '' }), []);
  const handleEditBlackout = useCallback(idx => openDialog(setEditBlackout, setBlackoutDialogOpen, { date: blackouts[idx]?.date ?? '', blackout_type: blackouts[idx]?.blackout_type ?? 'vacation', description: blackouts[idx]?.description ?? '', idx }), [blackouts]);
  const handleDeleteBlackout = useCallback(async idx => {
    try {
      await DocAndRegAppointmentService.deleteBlackout(blackouts[idx].blackout_id);
      reloadBlackouts();
    } catch {
      setError('Ошибка при удалении выходного/отпуска');
    }
  }, [blackouts, reloadBlackouts]);
  const handleBlackoutDialogSave = useCallback(async () => {
    try {
      if (editBlackout.idx !== undefined && blackouts[editBlackout.idx]?.blackout_id) {
        await DocAndRegAppointmentService.updateBlackout(blackouts[editBlackout.idx].blackout_id, {
          doctor_id: doctorId,
          date: editBlackout.date,
          blackout_type: editBlackout.blackout_type,
          description: editBlackout.description,
        });
      } else {
        await DocAndRegAppointmentService.createBlackout({
          doctor_id: doctorId,
          date: editBlackout.date,
          blackout_type: editBlackout.blackout_type,
          description: editBlackout.description,
        });
      }
      reloadBlackouts();
      setBlackoutDialogOpen(false);
      setEditBlackout(null);
    } catch {
      setError('Ошибка при сохранении выходного/отпуска');
    }
  }, [editBlackout, blackouts, doctorId, reloadBlackouts]);

  // Срочные приёмы
  const handleAddUrgent = useCallback(() => openDialog(setEditUrgent, setUrgentDialogOpen, { date: '', time: '', description: '' }), []);
  const handleEditUrgent = useCallback(idx => openDialog(setEditUrgent, setUrgentDialogOpen, { date: urgentAppointments[idx]?.date ?? '', time: urgentAppointments[idx]?.time ?? '', description: urgentAppointments[idx]?.description ?? '', idx }), [urgentAppointments]);
  const handleDeleteUrgent = useCallback(async idx => {
    try {
      await DocAndRegAppointmentService.deleteUrgentAppointment(urgentAppointments[idx].urgent_id);
      reloadUrgent();
    } catch {
      setError('Ошибка при удалении срочного приёма');
    }
  }, [urgentAppointments, reloadUrgent]);
  const handleUrgentDialogSave = useCallback(async () => {
    try {
      if (editUrgent.idx !== undefined && urgentAppointments[editUrgent.idx]?.urgent_id) {
        await DocAndRegAppointmentService.updateUrgentAppointment(urgentAppointments[editUrgent.idx].urgent_id, {
          doctor_id: doctorId,
          date: editUrgent.date,
          time: editUrgent.time,
          description: editUrgent.description,
        });
      } else {
        await DocAndRegAppointmentService.createUrgentAppointment({
          doctor_id: doctorId,
          date: editUrgent.date,
          time: editUrgent.time,
          description: editUrgent.description,
        });
      }
      reloadUrgent();
      setUrgentDialogOpen(false);
      setEditUrgent(null);
    } catch {
      setError('Ошибка при сохранении срочного приёма');
    }
  }, [editUrgent, urgentAppointments, doctorId, reloadUrgent]);

  // Общий лоадинг
  const loading = workTimesLoading || breaksLoading || blackoutsLoading || urgentLoading;
  const anyError = error || breaksError || blackoutsError || urgentError;

  // Универсальный компонент для списка сущностей
  const EntityList = useCallback(({ items, emptyText, renderItem }) => (
    items.length === 0
      ? <Typography color="text.secondary">{emptyText}</Typography>
      : items.map(renderItem)
  ), []);

  // Универсальный компонент для диалога
  const EntityDialog = ({
    open, onClose, onSave, title, fields, values, setValues
  }) => (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle sx={{ mb: 1.5 }}>{title}</DialogTitle>
      <DialogContent>
        {fields.map((field, i) => {
          // eslint-disable-next-line no-unused-vars
          const { defaultValue, ...fieldProps } = field;
          return (
            <TextField
              key={i}
              {...fieldProps}
              value={values?.[field.name] ?? ''}
              onChange={e => setValues({ ...values, [field.name]: field.parse ? field.parse(e.target.value) : e.target.value })}
              fullWidth
              sx={{ mb: i < fields.length - 1 ? 2 : 0, ...(field.sx || {}) }}
              select={!!field.options}
              SelectProps={field.options ? { native: true } : undefined}
            >
              {field.options && field.options.map((opt, j) =>
                <option key={j} value={opt.value}>{opt.label}</option>
              )}
            </TextField>
          );
        })}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Отмена</Button>
        <Button onClick={onSave} variant="contained">Сохранить</Button>
      </DialogActions>
    </Dialog>
  );

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}><CircularProgress /></Box>;
  }
  if (anyError) {
    return <Container><Typography color="error" variant="h6" sx={{ mt: 4 }}>{anyError}</Typography></Container>;
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        Редактирование графика работы
      </Typography>
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Рабочие дни и время приёма</Typography>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>День недели</TableCell>
                <TableCell align="center">Рабочий</TableCell>
                <TableCell>Начало</TableCell>
                <TableCell>Конец</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {workTimes.map((row, idx) => (
                <TableRow key={row.day_of_week}>
                  <TableCell>{row.day_name}</TableCell>
                  <TableCell align="center">
                    <Checkbox checked={!!row.is_working} onChange={() => handleWorkDayChange(idx)} />
                  </TableCell>
                  <TableCell>
                    <TextField type="time" size="small" value={row.start_time || ''} onChange={e => handleTimeChange(idx, 'start_time', e.target.value)} disabled={!row.is_working} />
                  </TableCell>
                  <TableCell>
                    <TextField type="time" size="small" value={row.end_time || ''} onChange={e => handleTimeChange(idx, 'end_time', e.target.value)} disabled={!row.is_working} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Paper sx={{ p: 3, mb: 4 }}>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
          <Typography variant="h6">Перерывы</Typography>
          <Button startIcon={<AddIcon />} onClick={handleAddBreak}>Добавить перерыв</Button>
        </Box>
        <EntityList
          items={breaks}
          emptyText="Нет перерывов"
          renderItem={(b, idx) => (
            <Box key={idx} display="flex" alignItems="center" mb={1}>
              <Typography sx={{ minWidth: 120 }}>{WEEKDAYS[b.day_of_week]}</Typography>
              <Typography sx={{ mx: 1 }}>{b.start_time} - {b.end_time}</Typography>
              <Typography sx={{ mx: 1, flex: 1 }}>{b.description}</Typography>
              <Tooltip title="Редактировать"><IconButton onClick={() => handleEditBreak(idx)}><EditIcon /></IconButton></Tooltip>
              <Tooltip title="Удалить"><IconButton onClick={() => handleDeleteBreak(idx)}><DeleteIcon /></IconButton></Tooltip>
            </Box>
          )}
        />
      </Paper>

      <Paper sx={{ p: 3, mb: 4 }}>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
          <Typography variant="h6">Выходные, отпуска, больничные</Typography>
          <Button startIcon={<AddIcon />} onClick={handleAddBlackout}>Добавить</Button>
        </Box>
        <EntityList
          items={blackouts}
          emptyText="Нет выходных/отпусков"
          renderItem={(b, idx) => (
            <Box key={idx} display="flex" alignItems="center" mb={1}>
              <Typography sx={{ minWidth: 120 }}>{b.date}</Typography>
              <Typography sx={{ mx: 1 }}>{BLACKOUT_TYPES.find(t => t.value === b.blackout_type)?.label || b.blackout_type}</Typography>
              <Typography sx={{ mx: 1, flex: 1 }}>{b.description}</Typography>
              <Tooltip title="Редактировать"><IconButton onClick={() => handleEditBlackout(idx)}><EditIcon /></IconButton></Tooltip>
              <Tooltip title="Удалить"><IconButton onClick={() => handleDeleteBlackout(idx)}><DeleteIcon /></IconButton></Tooltip>
            </Box>
          )}
        />
      </Paper>

      <Paper sx={{ p: 3, mb: 4 }}>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
          <Typography variant="h6">Срочные/дополнительные приёмы</Typography>
          <Button startIcon={<AddIcon />} onClick={handleAddUrgent}>Добавить</Button>
        </Box>
        <EntityList
          items={urgentAppointments}
          emptyText="Нет срочных приёмов"
          renderItem={(u, idx) => (
            <Box key={idx} display="flex" alignItems="center" mb={1}>
              <Typography sx={{ minWidth: 120 }}>{u.date} {u.time}</Typography>
              <Typography sx={{ mx: 1, flex: 1 }}>{u.description}</Typography>
              <Tooltip title="Редактировать"><IconButton onClick={() => handleEditUrgent(idx)}><EditIcon /></IconButton></Tooltip>
              <Tooltip title="Удалить"><IconButton onClick={() => handleDeleteUrgent(idx)}><DeleteIcon /></IconButton></Tooltip>
              <Tooltip title="Срочный приём"><WarningIcon color="warning" /></Tooltip>
            </Box>
          )}
        />
      </Paper>

      <Box display="flex" justifyContent="flex-end" mt={3}>
        <Button variant="contained" color="primary" onClick={handleSaveSchedule}>Сохранить изменения</Button>
      </Box>

      {/* Диалог перерыва */}
      <EntityDialog
        open={breakDialogOpen}
        onClose={() => setBreakDialogOpen(false)}
        onSave={handleBreakDialogSave}
        title={editBreak?.idx !== undefined ? 'Редактировать перерыв' : 'Добавить перерыв'}
        values={editBreak || {}}
        setValues={setEditBreak}
        fields={[
          {
            name: 'day_of_week',
            label: 'День недели',
            options: WEEKDAYS.map((d, i) => ({ value: i, label: d })),
            parse: v => Number(v)
          },
          { name: 'start_time', label: 'Начало', type: 'time' },
          { name: 'end_time', label: 'Конец', type: 'time' },
          { name: 'description', label: 'Описание' }
        ]}
      />

      {/* Диалог blackout */}
      <EntityDialog
        open={blackoutDialogOpen}
        onClose={() => setBlackoutDialogOpen(false)}
        onSave={handleBlackoutDialogSave}
        title={editBlackout?.idx !== undefined ? 'Редактировать' : 'Добавить выходной/отпуск'}
        values={editBlackout || {}}
        setValues={setEditBlackout}
        fields={[
          { 
            name: 'date', 
            label: 'Дата', 
            type: 'date', 
            InputLabelProps: { shrink: true },
            sx: { mt: 1 }
          },
          {
            name: 'blackout_type',
            label: 'Тип',
            options: BLACKOUT_TYPES,
            sx: { mt: 2 }
          },
          { 
            name: 'description', 
            label: 'Описание',
            sx: { mt: 2 }
          }
        ]}
      />

      {/* Диалог срочного приёма */}
      <EntityDialog
        open={urgentDialogOpen}
        onClose={() => setUrgentDialogOpen(false)}
        onSave={handleUrgentDialogSave}
        title={editUrgent?.idx !== undefined ? 'Редактировать срочный приём' : 'Добавить срочный приём'}
        values={editUrgent || {}}
        setValues={setEditUrgent}
        fields={[
          { name: 'date', label: 'Дата', type: 'date' },
          { name: 'time', label: 'Время', type: 'time' },
          { name: 'description', label: 'Описание' }
        ]}
      />
    </Container>
  );
};

export default Schedule;