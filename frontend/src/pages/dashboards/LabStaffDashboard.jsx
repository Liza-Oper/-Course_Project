import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  CircularProgress,
  Snackbar,
  Alert,
  TextField,
  InputAdornment,
  IconButton,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Grid,
  Card,
  CardContent,
  Chip,
  useMediaQuery
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ScheduleIcon from '@mui/icons-material/Schedule';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import { labResultsService } from '../../services';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@mui/material/styles';

const STATUS_OPTIONS = [
  { value: '', label: 'Все статусы' },
  { value: 'pending', label: 'Ожидает' },
  { value: 'in_progress', label: 'В процессе' },
  { value: 'ready', label: 'Выполнен' },
  { value: 'delivered', label: 'Доставлен' },
];

/**
 * Дашборд для сотрудников лаборатории
 */
export const LabStaffDashboard = () => {
  const [summary, setSummary] = useState({ total: 0, ready: 0, pending: 0, overdue: 0 });
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [types, setTypes] = useState([]);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // Загрузка типов анализов
  useEffect(() => {
    labResultsService.getTestTypes()
      .then(data => setTypes(Array.isArray(data) ? data : (data.results || [])))
      .catch(() => setTypes([]));
  }, []);

  // Загрузка сегодняшних назначений и сводки
  const fetchToday = useCallback(async () => {
    setLoading(true);
    try {
      // Получаем все анализы за сегодня с фильтрами
      const today = new Date().toISOString().slice(0, 10);
      let params = { start_date: today, end_date: today };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.analysis_type = typeFilter;
      const response = await labResultsService.getAllLabResults(params);
      const data = Array.isArray(response) ? response : (response.results || []);
      setAppointments(data);
      // Сводка
      const total = data.length;
      const ready = data.filter(r => r.status === 'ready').length;
      const pending = data.filter(r => r.status === 'pending').length;
      // Просроченные: если есть created_at < today и status != ready
      const overdue = data.filter(r => r.status !== 'ready' && new Date(r.created_at).toISOString().slice(0, 10) < today).length;
      setSummary({ total, ready, pending, overdue });
    } catch {
      setAppointments([]);
      setSummary({ total: 0, ready: 0, pending: 0, overdue: 0 });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, typeFilter]);

  useEffect(() => {
    fetchToday();
  }, [fetchToday]);

  // Быстрый переход к результату
  const handleGoToResult = (result) => {
    navigate(`/lab-results?patient_id=${result.patient?.user_id || ''}&date=${result.created_at.slice(0, 10)}`);
  };

  return (
    <Box sx={{ px: isMobile ? 0.5 : 0 }}>
      {/* Сводка */}
      <Grid container spacing={isMobile ? 1 : 2} mb={isMobile ? 1 : 2} justifyContent="center">
        <Grid item xs={12} md={3}>
          <Card sx={{ bgcolor: 'primary.light', color: 'primary.contrastText', mb: isMobile ? 1 : 0 }}>
            <CardContent sx={{ p: isMobile ? 1.2 : 2 }}>
              <Typography variant={isMobile ? 'body2' : 'subtitle2'}>Всего на сегодня</Typography>
              <Typography variant={isMobile ? 'h5' : 'h4'}>{summary.total}</Typography>
              <Box mt={isMobile ? 1 : 2} display="flex" justifyContent="center">
                <Button 
                  variant="contained" 
                  color="primary" 
                  size={isMobile ? 'small' : 'medium'} 
                  sx={{ mt: isMobile ? 1 : 2, width: isMobile ? '100%' : 'auto', fontSize: isMobile ? '0.9rem' : '1rem' }}
                  onClick={() => navigate('/lab-results')}
                >
                  Все результаты
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card sx={{ bgcolor: 'success.light', color: 'success.contrastText', mb: isMobile ? 1 : 0 }}>
            <CardContent sx={{ p: isMobile ? 1.2 : 2 }}>
              <Typography variant={isMobile ? 'body2' : 'subtitle2'}>Выполнено</Typography>
              <Typography variant={isMobile ? 'h5' : 'h4'}>{summary.ready}</Typography>
              <Box mt={isMobile ? 1 : 2} display="flex" justifyContent="center">
                <Button 
                  variant="contained" 
                  color="success" 
                  size={isMobile ? 'small' : 'medium'} 
                  sx={{ mt: isMobile ? 1 : 2, width: isMobile ? '100%' : 'auto', fontSize: isMobile ? '0.9rem' : '1rem' }}
                  onClick={() => navigate('/lab-results?status=ready')}
                >
                  Готовые результаты
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card sx={{ bgcolor: 'warning.light', color: 'warning.contrastText', mb: isMobile ? 1 : 0 }}>
            <CardContent sx={{ p: isMobile ? 1.2 : 2 }}>
              <Typography variant={isMobile ? 'body2' : 'subtitle2'}>Ожидает</Typography>
              <Typography variant={isMobile ? 'h5' : 'h4'}>{summary.pending}</Typography>
              <Box mt={isMobile ? 1 : 2} display="flex" justifyContent="center">
                <Button 
                  variant="contained" 
                  color="warning" 
                  size={isMobile ? 'small' : 'medium'} 
                  sx={{ mt: isMobile ? 1 : 2, width: isMobile ? '100%' : 'auto', fontSize: isMobile ? '0.9rem' : '1rem' }}
                  onClick={() => navigate('/lab-results?status=pending')}
                >
                  Ожидающие обработки
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Фильтры и быстрый поиск */}
      <Paper sx={{ mb: isMobile ? 1 : 2, p: isMobile ? 1.2 : 2 }}>
        <Box display="flex" gap={isMobile ? 1 : 2} flexDirection={isMobile ? 'column' : 'row'} flexWrap={isMobile ? 'nowrap' : 'wrap'}>
          <FormControl size={isMobile ? 'small' : 'medium'} sx={{ minWidth: isMobile ? 120 : 160 }}>
            <InputLabel>Статус</InputLabel>
            <Select
              value={statusFilter}
              label="Статус"
              onChange={e => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map(opt => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size={isMobile ? 'small' : 'medium'} sx={{ minWidth: isMobile ? 120 : 180 }}>
            <InputLabel>Тип анализа</InputLabel>
            <Select
              value={typeFilter}
              label="Тип анализа"
              onChange={e => setTypeFilter(e.target.value)}
            >
              <MenuItem value="">Все типы</MenuItem>
              {Array.isArray(types) && types.map(type => (
                <MenuItem key={type.id} value={type.id}>{type.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Поиск пациента"
            value={search}
            onChange={e => setSearch(e.target.value)}
            size={isMobile ? 'small' : 'medium'}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton size={isMobile ? 'small' : 'medium'}>
                    <SearchIcon />
                  </IconButton>
                </InputAdornment>
              )
            }}
          />
        </Box>
      </Paper>

      {/* Сегодняшние назначения */}
      <Paper sx={{ p: isMobile ? 1.2 : 2 }}>
        <Typography variant={isMobile ? 'subtitle1' : 'h6'} sx={{ p: isMobile ? 1 : 2, pb: 0 }}>{'Сегодняшние назначения'}</Typography>
        {isMobile ? (
          <Box>
            {loading ? (
              <Box display="flex" justifyContent="center" alignItems="center" py={2}>
                <CircularProgress size={24} />
              </Box>
            ) : appointments.length === 0 ? (
              <Box textAlign="center" py={2}>
                Нет назначений на сегодня
              </Box>
            ) : (
              appointments.map((result) => (
                <Paper key={result.result_id} sx={{ mb: 1, p: 1.2, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                  <Typography variant="subtitle2" fontWeight={600}>
                    {result.patient?.last_name} {result.patient?.first_name}
                  </Typography>
                  <Typography variant="body2">Тип анализа: {result.analysis_type?.name}</Typography>
                  <Box display="flex" alignItems="center" gap={1} mt={0.5}>
                    {result.status === 'pending' && <Chip label="Ожидает" color="warning" size="small" />}
                    {result.status === 'in_progress' && <Chip label="В процессе" color="info" size="small" />}
                    {result.status === 'ready' && <Chip label="Выполнен" color="success" size="small" />}
                    {result.status === 'delivered' && <Chip label="Доставлен" color="default" size="small" />}
                    {!['pending', 'in_progress', 'ready', 'delivered'].includes(result.status) && result.status}
                  </Box>
                  <Typography variant="body2">Время: {new Date(result.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</Typography>
                  <Button
                    variant="outlined"
                    size="small"
                    fullWidth
                    endIcon={<ArrowForwardIcon fontSize="small" />}
                    sx={{ mt: 1 }}
                    onClick={() => handleGoToResult(result)}
                  >
                    Перейти к результату
                  </Button>
                </Paper>
              ))
            )}
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Пациент</TableCell>
                  <TableCell>Тип анализа</TableCell>
                  <TableCell>Статус</TableCell>
                  <TableCell>Дата</TableCell>
                  <TableCell>Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      <CircularProgress size={32} />
                    </TableCell>
                  </TableRow>
                ) : appointments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      Нет назначений на сегодня
                    </TableCell>
                  </TableRow>
                ) : (
                  appointments.map((result) => (
                    <TableRow key={result.result_id}>
                      <TableCell>{result.patient?.last_name} {result.patient?.first_name}</TableCell>
                      <TableCell>{result.analysis_type?.name}</TableCell>
                      <TableCell>
                        {result.status === 'pending' && <Chip label="Ожидает" color="warning" size="small" />}
                        {result.status === 'in_progress' && <Chip label="В процессе" color="info" size="small" />}
                        {result.status === 'ready' && <Chip label="Выполнен" color="success" size="small" />}
                        {result.status === 'delivered' && <Chip label="Доставлен" color="default" size="small" />}
                        {![ 'pending', 'in_progress', 'ready', 'delivered' ].includes(result.status) && result.status}
                      </TableCell>
                      <TableCell>{new Date(result.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</TableCell>
                      <TableCell>
                        <Button
                          variant="outlined"
                          size="small"
                          endIcon={<ArrowForwardIcon />}
                          onClick={() => handleGoToResult(result)}
                        >
                          Перейти к результату
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Box>
  );
}; 