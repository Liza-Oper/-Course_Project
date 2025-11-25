import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Container, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Button, Chip, Dialog, DialogContent, DialogTitle, IconButton, Snackbar, Alert, Tooltip, MenuItem, Select,
  TextField, InputAdornment, LinearProgress, Tabs, Tab, Grid, Divider, List, ListItem, ListItemText, FormControl, InputLabel,
  useMediaQuery, useTheme
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import PrintIcon from '@mui/icons-material/Print';
import SendIcon from '@mui/icons-material/Send';
import CloseIcon from '@mui/icons-material/Close';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import { labResultsService } from '../../services';
import { useLocation } from 'react-router-dom';

const STATUS_OPTIONS = [
  { value: '', label: 'Все статусы' },
  { value: 'pending', label: 'Ожидает' },
  { value: 'in_progress', label: 'В процессе' },
  { value: 'ready', label: 'Выполнен' },
  { value: 'delivered', label: 'Доставлен' },
];

const LabResults = () => {
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  // Фильтры
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [types, setTypes] = useState([]);

  // Данные
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedResult, setSelectedResult] = useState(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyTab, setHistoryTab] = useState(0);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });

  // Для формы
  const [editData, setEditData] = useState({ results_data: {}, comment: '', file: null });
  const [saving, setSaving] = useState(false);

  // Применяем параметры URL при загрузке
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    
    // Устанавливаем фильтры из URL-параметров
    if (searchParams.has('status')) {
      setStatusFilter(searchParams.get('status'));
    }
    
    if (searchParams.has('patient_id')) {
      setSearch(searchParams.get('patient_id'));
    }
    
    if (searchParams.has('date')) {
      setDateFrom(searchParams.get('date'));
      setDateTo(searchParams.get('date'));
    }
    
    if (searchParams.has('type')) {
      setTypeFilter(searchParams.get('type'));
    }
  }, [location.search]);

  // Загрузка справочника типов анализов
  useEffect(() => {
    labResultsService.getTestTypes()
      .then(data => setTypes(Array.isArray(data) ? data : (data.results || [])))
      .catch(() => setTypes([]));
  }, []);

  // Загрузка анализов с фильтрами
  const fetchResults = useCallback(async () => {
    setLoading(true);
    try {
      let params = {};
      if (search) params.search = search;
      if (dateFrom) params.start_date = dateFrom;
      if (dateTo) params.end_date = dateTo;
      if (typeFilter) params.analysis_type = typeFilter;
      if (statusFilter) params.status = statusFilter;
      const response = await labResultsService.getAllLabResults(params);
      const data = Array.isArray(response) ? response : (response.results || []);
      setResults(data);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [search, dateFrom, dateTo, typeFilter, statusFilter]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  // Открыть просмотр результата
  const handleViewResult = async (result) => {
    setSelectedResult(result);
    setViewDialogOpen(true);
    // Загрузка истории изменений
    try {
      const historyData = await labResultsService.getLabResultHistory(result.result_id);
      setHistory(Array.isArray(historyData) ? historyData : (historyData.results || []));
    } catch {
      setHistory([]);
    }
  };

  // Открыть форму редактирования
  const handleEditResult = (result) => {
    setEditData({
      results_data: result.results_data || {},
      comment: result.comment || '',
      file: null
    });
    setSelectedResult(result);
    setEditDialogOpen(true);
  };

  // Сохранить результат
  const handleSaveResult = async () => {
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('results_data', JSON.stringify(editData.results_data));
      formData.append('comment', editData.comment);
      if (editData.file) formData.append('file', editData.file);
      formData.append('status', 'ready');
      await labResultsService.updateLabResult(selectedResult.result_id, formData);
      setSnackbar({ open: true, message: 'Результат успешно сохранён', severity: 'success' });
      setEditDialogOpen(false);
      fetchResults();
    } catch {
      setSnackbar({ open: true, message: 'Ошибка сохранения результата', severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  // Печать результата
  const handlePrint = async (result) => {
    try {
      const win = window.open(`/api/lab-results/lab-results/${result.result_id}/print/`, '_blank');
      if (!win) setSnackbar({ open: true, message: 'Не удалось открыть окно печати', severity: 'error' });
    } catch {
      setSnackbar({ open: true, message: 'Ошибка печати', severity: 'error' });
    }
  };

  // Отправить врачу
  const handleSendToDoctor = async (result) => {
    try {
      await labResultsService.sendToDoctor(result.result_id);
      setSnackbar({ open: true, message: 'Результат отправлен врачу', severity: 'success' });
    } catch {
      setSnackbar({ open: true, message: 'Ошибка отправки врачу', severity: 'error' });
    }
  };

  // Отправить пациенту
  const handleSendToPatient = async (result) => {
    try {
      await labResultsService.sendToPatient(result.result_id);
      setSnackbar({ open: true, message: 'Результат отправлен пациенту', severity: 'success' });
    } catch {
      setSnackbar({ open: true, message: 'Ошибка отправки пациенту', severity: 'error' });
    }
  };

  // UI
  return (
    <Container maxWidth={isMobile ? 'sm' : 'xl'} sx={{ mt: isMobile ? 2 : 4, mb: isMobile ? 2 : 4, px: isMobile ? 0.5 : 2 }}>
      <Paper sx={{ mb: isMobile ? 1.5 : 2, p: isMobile ? 1 : 2 }}>
        <Box display="flex" gap={isMobile ? 1 : 2} flexWrap="wrap" alignItems="center" flexDirection={isMobile ? 'column' : 'row'}>
          <TextField
            label="Поиск (ФИО, карта, ID анализа)"
            value={search}
            onChange={e => setSearch(e.target.value)}
            size={isMobile ? 'small' : 'medium'}
            InputLabelProps={{ shrink: true }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton size="small">
                    <SearchIcon fontSize={isMobile ? 'small' : 'medium'} />
                  </IconButton>
                </InputAdornment>
              )
            }}
            sx={{ minWidth: isMobile ? 180 : 260, width: isMobile ? '100%' : undefined }}
            fullWidth={isMobile}
          />
          <TextField
            label="Дата с"
            type="date"
            value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
            size={isMobile ? 'small' : 'medium'}
            InputLabelProps={{ shrink: true }}
            sx={{ width: isMobile ? '100%' : undefined }}
            fullWidth={isMobile}
          />
          <TextField
            label="Дата по"
            type="date"
            value={dateTo}
            onChange={e => setDateTo(e.target.value)}
            size={isMobile ? 'small' : 'medium'}
            InputLabelProps={{ shrink: true }}
            sx={{ width: isMobile ? '100%' : undefined }}
            fullWidth={isMobile}
          />
          <FormControl size={isMobile ? 'small' : 'medium'} sx={{ minWidth: isMobile ? 120 : 180, width: isMobile ? '100%' : undefined }} fullWidth={isMobile}>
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
          <FormControl size={isMobile ? 'small' : 'medium'} sx={{ minWidth: isMobile ? 100 : 160, width: isMobile ? '100%' : undefined }} fullWidth={isMobile}>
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
          <Button variant="contained" onClick={fetchResults} sx={{ ml: isMobile ? 0 : 2, width: isMobile ? '100%' : undefined }} size={isMobile ? 'medium' : 'large'} fullWidth={isMobile}>Поиск</Button>
        </Box>
      </Paper>

      <Paper sx={{ p: isMobile ? 0.5 : 0 }}>
        {loading && <LinearProgress />}
        <Box sx={{ width: '100%', overflowX: isMobile ? 'auto' : 'visible' }}>
          <TableContainer>
            <Table size={isMobile ? 'small' : 'medium'} sx={{ minWidth: isMobile ? 600 : 0 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Пациент</TableCell>
                  <TableCell>Дата и время</TableCell>
                  <TableCell>Тип анализа</TableCell>
                  <TableCell>Статус</TableCell>
                  <TableCell>Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {results.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center">Нет данных</TableCell>
                  </TableRow>
                ) : results.map(result => (
                  <TableRow key={result.result_id}>
                    <TableCell>{result.patient?.last_name} {result.patient?.first_name}</TableCell>
                    <TableCell>{new Date(result.created_at).toLocaleString('ru-RU')}</TableCell>
                    <TableCell>{result.analysis_type?.name}</TableCell>
                    <TableCell>
                      {result.status === 'pending' && <Chip label="Ожидает" color="warning" size="small" />}
                      {result.status === 'in_progress' && <Chip label="В процессе" color="info" size="small" />}
                      {result.status === 'ready' && <Chip label="Выполнен" color="success" size="small" />}
                      {result.status === 'delivered' && <Chip label="Доставлен" color="default" size="small" />}
                      {![ 'pending', 'in_progress', 'ready', 'delivered' ].includes(result.status) && result.status}
                    </TableCell>
                    <TableCell>
                      <Tooltip title="Просмотреть результат">
                        <IconButton color="primary" onClick={() => handleViewResult(result)} size={isMobile ? 'small' : 'medium'}>
                          <VisibilityIcon fontSize={isMobile ? 'small' : 'medium'} />
                        </IconButton>
                      </Tooltip>
                      {result.status !== 'ready' && result.status !== 'delivered' && (
                        <Tooltip title="Внести результат">
                          <IconButton color="success" onClick={() => handleEditResult(result)} size={isMobile ? 'small' : 'medium'}>
                            <EditIcon fontSize={isMobile ? 'small' : 'medium'} />
                          </IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </Paper>

      {/* Просмотр результата */}
      <Dialog open={viewDialogOpen} onClose={() => setViewDialogOpen(false)} maxWidth={isMobile ? false : 'md'} fullWidth fullScreen={isMobile}>
        <DialogTitle sx={{ px: isMobile ? 1 : 3, py: isMobile ? 1 : 2 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant={isMobile ? 'subtitle1' : 'h6'}>Результат анализа</Typography>
            <IconButton onClick={() => setViewDialogOpen(false)} size={isMobile ? 'small' : 'medium'}><CloseIcon fontSize={isMobile ? 'small' : 'medium'} /></IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ px: isMobile ? 1 : 3, py: isMobile ? 1 : 2 }}>
          {selectedResult && (
            <Box>
              <Grid container spacing={isMobile ? 1 : 2}>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2">Пациент:</Typography>
                  <Typography>{selectedResult.patient?.last_name} {selectedResult.patient?.first_name}</Typography>
                  <Typography variant="subtitle2" mt={2}>Тип анализа:</Typography>
                  <Typography>{selectedResult.analysis_type?.name}</Typography>
                  <Typography variant="subtitle2" mt={2}>Дата и время:</Typography>
                  <Typography>{new Date(selectedResult.created_at).toLocaleString('ru-RU')}</Typography>
                  <Typography variant="subtitle2" mt={2}>Комментарий:</Typography>
                  <Typography>{selectedResult.comment || '-'}</Typography>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2">Показатели:</Typography>
                  <Box sx={{ bgcolor: '#f7f7f7', p: isMobile ? 1 : 2, borderRadius: 2, mb: 2 }}>
                    {selectedResult.results_data && Object.keys(selectedResult.results_data).length > 0 ? (
                      <List dense={isMobile}>
                        {Object.entries(selectedResult.results_data).map(([key, value]) => (
                          <ListItem key={key}>
                            <ListItemText primary={key} secondary={value} />
                          </ListItem>
                        ))}
                      </List>
                    ) : (
                      <Typography color="text.secondary">Нет данных</Typography>
                    )}
                  </Box>
                  {selectedResult.file_url && (
                    <Button
                      href={selectedResult.file_url}
                      target="_blank"
                      rel="noopener"
                      startIcon={<FileDownloadIcon />}
                      sx={{ mb: 2 }}
                      size={isMobile ? 'small' : 'medium'}
                      fullWidth={isMobile}
                    >
                      Скачать файл
                    </Button>
                  )}
                </Grid>
              </Grid>
              <Divider sx={{ my: isMobile ? 1 : 2 }} />
              <Box display="flex" gap={isMobile ? 1 : 2} flexDirection={isMobile ? 'column' : 'row'}>
                <Button variant="outlined" startIcon={<PrintIcon />} onClick={() => handlePrint(selectedResult)} size={isMobile ? 'small' : 'medium'} fullWidth={isMobile}>
                  Печать
                </Button>
                <Button variant="outlined" startIcon={<SendIcon />} onClick={() => handleSendToDoctor(selectedResult)} size={isMobile ? 'small' : 'medium'} fullWidth={isMobile}>
                  Отправить врачу
                </Button>
                <Button variant="outlined" startIcon={<SendIcon />} onClick={() => handleSendToPatient(selectedResult)} size={isMobile ? 'small' : 'medium'} fullWidth={isMobile}>
                  Отправить пациенту
                </Button>
                {selectedResult.status !== 'ready' && selectedResult.status !== 'delivered' && (
                  <Button variant="contained" startIcon={<EditIcon />} onClick={() => { setViewDialogOpen(false); handleEditResult(selectedResult); }} size={isMobile ? 'small' : 'medium'} fullWidth={isMobile}>
                    Редактировать
                  </Button>
                )}
              </Box>
              <Tabs value={historyTab} onChange={(_, v) => setHistoryTab(v)} sx={{ mt: isMobile ? 2 : 3 }} variant={isMobile ? 'fullWidth' : 'standard'}>
                <Tab label="История изменений" />
              </Tabs>
              {historyTab === 0 && (
                <Box sx={{ mt: isMobile ? 1 : 2 }}>
                  {history.length === 0 ? (
                    <Typography color="text.secondary">Нет истории изменений</Typography>
                  ) : (
                    <List dense={isMobile}>
                      {history.map(h => (
                        <ListItem key={h.id}>
                          <ListItemText
                            primary={`${h.field}: ${h.old_value || '-'} → ${h.new_value || '-'}`}
                            secondary={`Изменил: ${h.changed_by?.last_name || ''} ${h.changed_by?.first_name || ''} (${new Date(h.changed_at).toLocaleString('ru-RU')})`}
                          />
                        </ListItem>
                      ))}
                    </List>
                  )}
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
      </Dialog>

      {/* Внесение/редактирование результата */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth={isMobile ? false : 'sm'} fullWidth fullScreen={isMobile}>
        <DialogTitle sx={{ px: isMobile ? 1 : 3, py: isMobile ? 1 : 2 }}>Внесение результата анализа</DialogTitle>
        <DialogContent sx={{ px: isMobile ? 1 : 3, py: isMobile ? 1 : 2 }}>
          <Box component="form" sx={{ mt: 1 }}>
            <Typography variant="subtitle2" gutterBottom>Показатели (универсально):</Typography>
            {Object.keys(editData.results_data || {}).map(key => (
              <Box key={key} display="flex" gap={1} alignItems="center" mb={1}>
                <TextField
                  label={key}
                  value={editData.results_data[key]}
                  onChange={e => setEditData(ed => ({ ...ed, results_data: { ...ed.results_data, [key]: e.target.value } }))}
                  size={isMobile ? 'small' : 'medium'}
                  fullWidth={isMobile}
                />
                <IconButton size={isMobile ? 'small' : 'medium'} onClick={() => setEditData(ed => { const d = { ...ed.results_data }; delete d[key]; return { ...ed, results_data: d }; })}>
                  <CloseIcon fontSize={isMobile ? 'small' : 'medium'} />
                </IconButton>
              </Box>
            ))}
            <Box display="flex" gap={1} mb={2} flexDirection={isMobile ? 'column' : 'row'}>
              <TextField
                label="Добавить показатель"
                size={isMobile ? 'small' : 'medium'}
                value={editData.newKey || ''}
                onChange={e => setEditData(ed => ({ ...ed, newKey: e.target.value }))}
                onKeyDown={e => {
                  if (e.key === 'Enter' && editData.newKey) {
                    setEditData(ed => ({ ...ed, results_data: { ...ed.results_data, [ed.newKey]: '' }, newKey: '' }));
                    e.preventDefault();
                  }
                }}
                fullWidth={isMobile}
              />
              <Button
                variant="outlined"
                size={isMobile ? 'small' : 'medium'}
                onClick={() => editData.newKey && setEditData(ed => ({ ...ed, results_data: { ...ed.results_data, [ed.newKey]: '' }, newKey: '' }))}
                fullWidth={isMobile}
              >
                Добавить
              </Button>
            </Box>
            <TextField
              label="Комментарий"
              value={editData.comment}
              onChange={e => setEditData(ed => ({ ...ed, comment: e.target.value }))}
              fullWidth
              multiline
              minRows={2}
              sx={{ mb: 2 }}
              size={isMobile ? 'small' : 'medium'}
            />
            <Button
              variant="contained"
              component="label"
              sx={{ mb: 2 }}
              size={isMobile ? 'small' : 'medium'}
              fullWidth={isMobile}
            >
              Прикрепить файл
              <input
                type="file"
                hidden
                onChange={e => setEditData(ed => ({ ...ed, file: e.target.files[0] }))}
              />
            </Button>
            <Box mt={2} display="flex" gap={isMobile ? 1 : 2} flexDirection={isMobile ? 'column' : 'row'}>
              <Button variant="contained" onClick={handleSaveResult} disabled={saving} size={isMobile ? 'small' : 'medium'} fullWidth={isMobile}>
                Сохранить результат
              </Button>
              <Button variant="outlined" onClick={() => setEditDialogOpen(false)} size={isMobile ? 'small' : 'medium'} fullWidth={isMobile}>
                Отмена
              </Button>
            </Box>
          </Box>
        </DialogContent>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: isMobile ? 'top' : 'bottom', horizontal: isMobile ? 'center' : 'right' }}
      >
        <Alert onClose={() => setSnackbar({ ...snackbar, open: false })} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default LabResults; 