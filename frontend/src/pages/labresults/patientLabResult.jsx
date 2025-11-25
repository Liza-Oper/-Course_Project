import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Button, Chip, Dialog, DialogContent, DialogTitle, IconButton, Snackbar, Alert, Tooltip,
  TextField, LinearProgress, Tab, Tabs, Grid, Divider, Card, CardContent,
  FormControl, InputLabel, Select, MenuItem, CircularProgress, Breadcrumbs,
  useMediaQuery, useTheme
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import CloseIcon from '@mui/icons-material/Close';
import PrintIcon from '@mui/icons-material/Print';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import { labResultsService } from '../../services';
import { Link as RouterLink } from 'react-router-dom';

const PatientLabResult = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // Состояния для фильтров
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [types, setTypes] = useState([]);

  // Состояния для данных
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedResult, setSelectedResult] = useState(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [tabValue, setTabValue] = useState(0);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });

  // Загрузка справочника типов анализов
  useEffect(() => {
    labResultsService.getLabTestTypes()
      .then(data => setTypes(Array.isArray(data) ? data : (data.results || [])))
      .catch(() => setTypes([]));
  }, []);

  // Загрузка анализов с фильтрами
  const fetchResults = useCallback(async () => {
    setLoading(true);
    try {
      let params = {};
      if (dateFrom) params.start_date = dateFrom;
      if (dateTo) params.end_date = dateTo;
      if (typeFilter) params.analysis_type = typeFilter;
      if (statusFilter) params.status = statusFilter;
      
      const response = await labResultsService.getPatientLabResults(params);
      const data = Array.isArray(response) ? response : (response.results || []);
      setResults(data);
    } catch (error) {
      console.error('Ошибка при загрузке результатов:', error);
      setResults([]);
      setSnackbar({ 
        open: true, 
        message: 'Не удалось загрузить результаты анализов', 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, typeFilter, statusFilter]);

  // Сброс всех фильтров
  const handleResetFilters = () => {
    setDateFrom('');
    setDateTo('');
    setTypeFilter('');
    setStatusFilter('');
    // Вызов fetchResults произойдет автоматически через useEffect из-за изменения зависимостей
  };

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  // Открыть просмотр результата
  const handleViewResult = async (result) => {
    setSelectedResult(result);
    setViewDialogOpen(true);
    
    if (result && !result.viewed) {
      try {
        await labResultsService.markResultAsViewed(result.result_id);
        // Обновляем список после отметки о прочтении
        fetchResults();
      } catch (error) {
        console.error('Ошибка при отметке результата как прочитанного:', error);
      }
    }
  };

  // Скачать файл результата
  const handleDownloadFile = async (fileUrl) => {
    try {
      const blob = await labResultsService.downloadResultFile(fileUrl);
      
      // Создаем временную ссылку для скачивания
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Извлекаем имя файла из URL или используем стандартное имя
      const fileName = fileUrl.split('/').pop() || 'lab-result.pdf';
      link.setAttribute('download', fileName);
      
      document.body.appendChild(link);
      link.click();
      
      // Удаляем временную ссылку
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      setSnackbar({ 
        open: true, 
        message: 'Файл успешно скачан', 
        severity: 'success' 
      });
    } catch (error) {
      console.error('Ошибка при скачивании файла:', error);
      setSnackbar({ 
        open: true, 
        message: 'Не удалось скачать файл', 
        severity: 'error' 
      });
    }
  };

  // Печать результата
  const handlePrint = async (result) => {
    try {
      const win = window.open(`/api/lab-results/lab-results/${result.result_id}/print/`, '_blank');
      if (!win) {
        setSnackbar({ 
          open: true, 
          message: 'Не удалось открыть окно печати', 
          severity: 'error' 
        });
      }
    } catch (error) {
      console.error('Ошибка при печати:', error);
      setSnackbar({ 
        open: true, 
        message: 'Ошибка печати', 
        severity: 'error' 
      });
    }
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const closeSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const getStatusChip = (status) => {
    switch (status) {
      case 'pending':
        return <Chip label="Ожидает" color="warning" size="small" />;
      case 'in_progress':
        return <Chip label="В процессе" color="info" size="small" />;
      case 'ready':
        return <Chip label="Выполнен" color="success" size="small" />;
      case 'delivered':
        return <Chip label="Доставлен" color="default" size="small" />;
      default:
        return <Chip label={status || 'Неизвестно'} size="small" />;
    }
  };

  const renderResultDetails = () => {
    if (!selectedResult) return null;

    return (
      <Box>
        <Tabs value={tabValue} onChange={handleTabChange} sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tab label="Результаты" />
          <Tab label="Информация" />
          {selectedResult.files && selectedResult.files.length > 0 && <Tab label="Файлы" />}
        </Tabs>

        {tabValue === 0 && (
          <Box sx={{ p: 2 }}>
            {detailLoading ? (
              <Box display="flex" justifyContent="center" p={4}>
                <CircularProgress />
              </Box>
            ) : (
              <>
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                  Результаты анализа
                </Typography>
                {selectedResult.results_data && Object.keys(selectedResult.results_data).length > 0 ? (
                  <TableContainer component={Paper} variant="outlined" sx={{ mt: 2 }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Показатель</TableCell>
                          <TableCell>Результат</TableCell>
                          <TableCell>Единицы измерения</TableCell>
                          <TableCell>Референсные значения</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {Object.entries(selectedResult.results_data).map(([key, value]) => (
                          <TableRow key={key}>
                            <TableCell>{value.name || key}</TableCell>
                            <TableCell>
                              <Typography
                                fontWeight={
                                  value.is_abnormal || 
                                  (value.reference_range && 
                                   ((value.value < value.reference_range.min) || 
                                    (value.value > value.reference_range.max))
                                  ) ? 'bold' : 'normal'
                                }
                                color={
                                  value.is_abnormal || 
                                  (value.reference_range && 
                                   ((value.value < value.reference_range.min) || 
                                    (value.value > value.reference_range.max))
                                  ) ? 'error.main' : 'inherit'
                                }
                              >
                                {value.value}
                              </Typography>
                            </TableCell>
                            <TableCell>{value.unit || '-'}</TableCell>
                            <TableCell>
                              {value.reference_range 
                                ? `${value.reference_range.min} - ${value.reference_range.max}` 
                                : (value.normal_range || '-')}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                ) : (
                  <Typography color="text.secondary">
                    Детальные результаты не доступны
                  </Typography>
                )}

                {selectedResult.comment && (
                  <Box mt={3}>
                    <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                      Комментарий
                    </Typography>
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Typography>{selectedResult.comment}</Typography>
                    </Paper>
                  </Box>
                )}
              </>
            )}
          </Box>
        )}

        {tabValue === 1 && (
          <Box sx={{ p: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                  Основная информация
                </Typography>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Тип анализа:</Typography>
                      <Typography variant="body2" fontWeight="medium">
                        {selectedResult.analysis_type?.name || 'Не указан'}
                      </Typography>
                    </Box>
                    <Divider />
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Дата создания:</Typography>
                      <Typography variant="body2" fontWeight="medium">
                        {new Date(selectedResult.created_at).toLocaleString('ru-RU')}
                      </Typography>
                    </Box>
                    <Divider />
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Статус:</Typography>
                      {getStatusChip(selectedResult.status)}
                    </Box>
                    {selectedResult.doctor && (
                      <>
                        <Divider />
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="text.secondary">Врач:</Typography>
                          <Typography variant="body2" fontWeight="medium">
                            {`${selectedResult.doctor.last_name} ${selectedResult.doctor.first_name}`}
                          </Typography>
                        </Box>
                      </>
                    )}
                  </Box>
                </Paper>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                  Дополнительная информация
                </Typography>
                <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                  {selectedResult.additional_info ? (
                    <Typography>{selectedResult.additional_info}</Typography>
                  ) : (
                    <Typography color="text.secondary">
                      Дополнительная информация отсутствует
                    </Typography>
                  )}
                </Paper>
              </Grid>
            </Grid>
          </Box>
        )}

        {tabValue === 2 && selectedResult.files && (
          <Box sx={{ p: 2 }}>
            <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
              Прикрепленные файлы
            </Typography>
            <Box display="flex" flexDirection="column" gap={2}>
              {selectedResult.files.length === 0 ? (
                <Typography color="text.secondary">
                  Нет прикрепленных файлов
                </Typography>
              ) : (
                selectedResult.files.map((file, index) => (
                  <Paper key={index} variant="outlined" sx={{ p: 2 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                      <Typography>
                        {file.name || `Файл #${index + 1}`}
                      </Typography>
                      <Box>
                        <Tooltip title="Скачать файл">
                          <IconButton
                            size="small"
                            onClick={() => handleDownloadFile(file.url || file.file)}
                            color="primary"
                          >
                            <FileDownloadIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>
                  </Paper>
                ))
              )}
            </Box>
          </Box>
        )}
      </Box>
    );
  };

  return (
    <Box>
      {/* Заголовок и хлебные крошки */}
      <Box mb={isMobile ? 2 : 4}>
        <Typography variant={isMobile ? 'h6' : 'h5'} fontWeight="bold" color="primary">
          Мои результаты анализов
        </Typography>
      </Box>

      {/* Фильтры */}
      <Paper sx={{ mb: isMobile ? 2 : 3, p: isMobile ? 1 : 2 }}>
        <Box display="flex" gap={isMobile ? 1 : 2} flexWrap="wrap" alignItems="center" flexDirection={isMobile ? 'column' : 'row'}>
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
              <MenuItem value="">Все статусы</MenuItem>
              <MenuItem key="pending" value="pending">Ожидает</MenuItem>
              <MenuItem key="in_progress" value="in_progress">В процессе</MenuItem>
              <MenuItem key="ready" value="ready">Выполнен</MenuItem>
              <MenuItem key="delivered" value="delivered">Доставлен</MenuItem>
            </Select>
          </FormControl>
          <Button 
            variant="outlined" 
            onClick={handleResetFilters} 
            sx={{ ml: isMobile ? 0 : 'auto', width: isMobile ? '100%' : undefined }}
            color="secondary"
            size={isMobile ? 'medium' : 'large'}
            fullWidth={isMobile}
          >
            Сбросить
          </Button>
        </Box>
      </Paper>

      {/* Таблица результатов */}
      <Paper sx={{ position: 'relative', p: isMobile ? 0.5 : 0 }}>
        {loading && <LinearProgress sx={{ position: 'absolute', top: 0, left: 0, right: 0 }} />}
        <Box sx={{ width: '100%', overflowX: isMobile ? 'auto' : 'visible' }}>
          <TableContainer>
            <Table size={isMobile ? 'small' : 'medium'} sx={{ minWidth: isMobile ? 600 : 0 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Дата и время</TableCell>
                  <TableCell>Тип анализа</TableCell>
                  <TableCell>Статус</TableCell>
                  <TableCell>Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {results.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 3 }}>
                      {loading ? (
                        <CircularProgress size={24} />
                      ) : (
                        'Нет доступных результатов анализов'
                      )}
                    </TableCell>
                  </TableRow>
                ) : results.map(result => (
                  <TableRow key={result.result_id} 
                    sx={{ 
                      backgroundColor: !result.viewed ? `${theme.palette.primary.main}10` : 'inherit',
                      '&:hover': {
                        backgroundColor: theme.palette.action.hover
                      }
                    }}
                  >
                    <TableCell>{new Date(result.created_at).toLocaleString('ru-RU')}</TableCell>
                    <TableCell>{result.analysis_type?.name || '-'}</TableCell>
                    <TableCell>{getStatusChip(result.status)}</TableCell>
                    <TableCell>
                      <Box display="flex">
                        <Tooltip title="Просмотреть результат">
                          <IconButton 
                            size={isMobile ? 'small' : 'medium'} 
                            color="primary"
                            onClick={() => handleViewResult(result)}
                          >
                            <VisibilityIcon fontSize={isMobile ? 'small' : 'medium'} />
                          </IconButton>
                        </Tooltip>
                        {result.files && result.files.length > 0 && (
                          <Tooltip title="Скачать">
                            <IconButton 
                              size={isMobile ? 'small' : 'medium'} 
                              color="primary"
                              onClick={() => handleDownloadFile(result.files[0].url || result.files[0].file)}
                            >
                              <FileDownloadIcon fontSize={isMobile ? 'small' : 'medium'} />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </Paper>

      {/* Диалог просмотра результата */}
      <Dialog 
        open={viewDialogOpen} 
        onClose={() => setViewDialogOpen(false)}
        fullWidth
        maxWidth={isMobile ? false : 'md'}
        fullScreen={isMobile}
      >
        <DialogTitle sx={{ px: isMobile ? 1 : 3, py: isMobile ? 1 : 2 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant={isMobile ? 'subtitle1' : 'h6'}>
              {selectedResult?.analysis_type?.name || 'Результат анализа'}
            </Typography>
            <IconButton onClick={() => setViewDialogOpen(false)} size={isMobile ? 'small' : 'medium'}>
              <CloseIcon fontSize={isMobile ? 'small' : 'medium'} />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers sx={{ px: isMobile ? 1 : 3, py: isMobile ? 1 : 2 }}>
          {renderResultDetails()}
        </DialogContent>
      </Dialog>

      {/* Snackbar для уведомлений */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={closeSnackbar}
        anchorOrigin={{ vertical: isMobile ? 'top' : 'bottom', horizontal: isMobile ? 'center' : 'right' }}
      >
        <Alert onClose={closeSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default PatientLabResult;
