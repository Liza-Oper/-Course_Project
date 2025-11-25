import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Button, Chip, Dialog, DialogContent, DialogTitle, IconButton, Snackbar, Alert, Tooltip,
  TextField, InputAdornment, LinearProgress, Tabs, Tab, Grid, Divider, Card, CardContent,
  FormControl, InputLabel, Select, MenuItem, CircularProgress, Breadcrumbs, Stack,
  useMediaQuery
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import PrintIcon from '@mui/icons-material/Print';
import SendIcon from '@mui/icons-material/Send';
import CloseIcon from '@mui/icons-material/Close';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import AddIcon from '@mui/icons-material/Add';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import { labResultsService } from '../../services';
import { useTheme } from '@mui/material/styles';
import { Link as RouterLink } from 'react-router-dom';
import LabStaffResultEditor from './LabStaffResultEditor';
import LabStaffResultViewer from './LabStaffResultViewer';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
pdfMake.vfs = pdfFonts.vfs;

const STATUS_OPTIONS = [
  { value: '', label: 'Все статусы' },
  { value: 'pending', label: 'Ожидает' },
  { value: 'in_progress', label: 'В процессе' },
  { value: 'ready', label: 'Выполнен' },
  { value: 'delivered', label: 'Доставлен' },
];

const LabStaffResults = () => {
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
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });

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
    } catch (error) {
      console.error('Ошибка при загрузке результатов анализов:', error);
      setResults([]);
      setSnackbar({ 
        open: true, 
        message: 'Не удалось загрузить результаты анализов', 
        severity: 'error' 
      });
    } finally {
      setLoading(false);
    }
  }, [search, dateFrom, dateTo, typeFilter, statusFilter]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  // Открыть просмотр результата
  const handleViewResult = (result) => {
    setSelectedResult(result);
    setViewDialogOpen(true);
  };

  // Открыть форму редактирования результата
  const handleEditResult = (result) => {
    setSelectedResult(result);
    setEditDialogOpen(true);
  };

  // Открыть форму создания нового результата
  const handleAddResult = () => {
    setSelectedResult(null);
    setAddDialogOpen(true);
  };

  // Печать результата
  const handlePrintResult = (result) => {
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
      console.error('Ошибка при печати результата:', error);
      setSnackbar({
        open: true,
        message: 'Ошибка печати результата',
        severity: 'error'
      });
    }
  };

  // Отправить результат пациенту
  const handleSendToPatient = async (result) => {
    try {
      await labResultsService.sendToPatient(result.result_id);
      setSnackbar({
        open: true,
        message: 'Результат успешно отправлен пациенту',
        severity: 'success'
      });
      // Обновляем список результатов
      fetchResults();
    } catch (error) {
      console.error('Ошибка при отправке результата пациенту:', error);
      setSnackbar({
        open: true,
        message: 'Ошибка отправки результата пациенту',
        severity: 'error'
      });
    }
  };

  // Отправить результат врачу
  const handleSendToDoctor = async (result) => {
    try {
      await labResultsService.sendToDoctor(result.result_id);
      setSnackbar({
        open: true,
        message: 'Результат успешно отправлен врачу',
        severity: 'success'
      });
      // Обновляем список результатов
      fetchResults();
    } catch (error) {
      console.error('Ошибка при отправке результата врачу:', error);
      setSnackbar({
        open: true,
        message: 'Ошибка отправки результата врачу',
        severity: 'error'
      });
    }
  };

  // Отправить результат и пациенту, и врачу
  const handleSendToBoth = async (result) => {
    try {
      // Отправляем последовательно обоим получателям
      await Promise.all([
        labResultsService.sendToPatient(result.result_id),
        labResultsService.sendToDoctor(result.result_id)
      ]);
      
      setSnackbar({
        open: true,
        message: 'Результат успешно отправлен пациенту и врачу',
        severity: 'success'
      });
      // Обновляем список результатов
      fetchResults();
    } catch (error) {
      console.error('Ошибка при отправке результата пациенту и врачу:', error);
      setSnackbar({
        open: true,
        message: 'Ошибка отправки результата',
        severity: 'error'
      });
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

  const closeSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const handleResultSaved = () => {
    setEditDialogOpen(false);
    setAddDialogOpen(false);
    fetchResults();
    setSnackbar({
      open: true,
      message: 'Результат анализа успешно сохранен',
      severity: 'success'
    });
  };

  // --- PDF генерация ---
  const handleExportPdf = () => {
    const docDefinition = {
      content: [
        { text: 'Результаты анализов', style: 'header', margin: [0, 0, 0, 10] },
        {
          table: {
            headerRows: 1,
            widths: ['*', 'auto', '*', 'auto', 'auto'],
            body: [
              [
                { text: 'Пациент', style: 'tableHeader' },
                { text: 'Дата и время', style: 'tableHeader' },
                { text: 'Тип анализа', style: 'tableHeader' },
                { text: 'Статус', style: 'tableHeader' },
                { text: 'Комментарий', style: 'tableHeader' }
              ],
              ...results.map(result => [
                `${result.patient?.last_name || ''} ${result.patient?.first_name || ''}`.trim(),
                new Date(result.created_at).toLocaleString('ru-RU'),
                result.analysis_type?.name || '-',
                STATUS_OPTIONS.find(opt => opt.value === result.status)?.label || result.status,
                result.comment || '-'
              ])
            ]
          },
          layout: 'lightHorizontalLines',
          fontSize: 10
        }
      ],
      styles: {
        header: { fontSize: 16, bold: true },
        tableHeader: { bold: true, fontSize: 12, fillColor: '#eeeeee' }
      },
      defaultStyle: {
        font: 'Roboto'
      }
    };
    pdfMake.createPdf(docDefinition).download('lab_results.pdf');
  };

  const handleExportSinglePdf = (result) => {
    const getStatusText = (status) => {
      switch (status) {
        case 'pending': return 'Ожидает';
        case 'in_progress': return 'В процессе';
        case 'ready': return 'Выполнен';
        case 'delivered': return 'Доставлен';
        default: return status || 'Неизвестно';
      }
    };

    // Таблица результатов анализа
    const resultsTable = [
      [
        { text: 'Показатель', style: 'tableHeader' },
        { text: 'Результат', style: 'tableHeader' },
        { text: 'Ед. изм.', style: 'tableHeader' },
        { text: 'Референсные значения', style: 'tableHeader' }
      ],
      ...(
        result.results_data && Object.keys(result.results_data).length > 0
          ? Object.entries(result.results_data).map(([key, value]) => [
              value.name || key,
              value.value ?? '-',
              value.unit || '-',
              value.reference_range
                ? `${value.reference_range.min} - ${value.reference_range.max}`
                : (value.normal_range || '-')
            ])
          : [[{ text: 'Нет детальных результатов', colSpan: 4, alignment: 'center' }]]
      )
    ];

    // Информация о пациенте
    const patientInfo = [
      ['ФИО', `${result.patient?.last_name || ''} ${result.patient?.first_name || ''} ${result.patient?.middle_name || ''}`.trim()],
      result.patient?.birth_date ? ['Дата рождения', new Date(result.patient.birth_date).toLocaleDateString('ru-RU')] : null,
      result.patient?.email ? ['Email', result.patient.email] : null,
      result.patient?.phone ? ['Телефон', result.patient.phone] : null
    ].filter(Boolean);

    // Информация об анализе
    const analysisInfo = [
      ['Тип анализа', result.analysis_type?.name || 'Не указан'],
      ['Дата создания', new Date(result.created_at).toLocaleString('ru-RU')],
      ['Последнее обновление', new Date(result.updated_at).toLocaleString('ru-RU')],
      ['Статус', getStatusText(result.status)],
      result.doctor ? ['Направивший врач', `${result.doctor.last_name} ${result.doctor.first_name}`] : null,
      result.staff ? ['Лаборант', `${result.staff.last_name} ${result.staff.first_name}`] : null
    ].filter(Boolean);

    const docDefinition = {
      content: [
        { text: 'Результат анализа', style: 'header', margin: [0, 0, 0, 10] },
        { text: 'Результаты анализа', style: 'subheader', margin: [0, 10, 0, 4] },
        {
          table: {
            headerRows: 1,
            widths: ['*', 'auto', 'auto', 'auto'],
            body: resultsTable
          },
          layout: 'lightHorizontalLines',
          fontSize: 10
        },
        result.comment && { text: 'Комментарий лаборанта', style: 'subheader', margin: [0, 10, 0, 2] },
        result.comment && { text: result.comment, margin: [0, 0, 0, 10] },
        { text: 'Информация о пациенте', style: 'subheader', margin: [0, 10, 0, 4] },
        {
          table: {
            widths: ['auto', '*'],
            body: patientInfo
          },
          layout: 'noBorders',
          fontSize: 10
        },
        { text: 'Информация об анализе', style: 'subheader', margin: [0, 10, 0, 4] },
        {
          table: {
            widths: ['auto', '*'],
            body: analysisInfo
          },
          layout: 'noBorders',
          fontSize: 10
        }
      ].filter(Boolean),
      styles: {
        header: { fontSize: 16, bold: true },
        subheader: { fontSize: 13, bold: true },
        tableHeader: { bold: true, fontSize: 12, fillColor: '#eeeeee' }
      },
      defaultStyle: {
        font: 'Roboto'
      }
    };
    pdfMake.createPdf(docDefinition).download(`lab_result_${result.result_id}.pdf`);
  };

  return (
    <Box sx={{ px: isMobile ? 0.5 : 0 }}>
      {/* Заголовок и хлебные крошки */}
      <Box mb={isMobile ? 2 : 4}>
        <Breadcrumbs
          separator={<NavigateNextIcon fontSize="small" />}
          aria-label="breadcrumb"
          sx={{ mb: 1 }}
        >
          <RouterLink to="/" style={{ color: theme.palette.text.primary, textDecoration: 'none' }}>
            Главная
          </RouterLink>
          <Typography color="text.primary">Результаты анализов</Typography>
        </Breadcrumbs>
        <Stack direction={isMobile ? 'column' : 'row'} justifyContent="space-between" alignItems={isMobile ? 'stretch' : 'center'} gap={isMobile ? 1 : 0}>
          <Typography variant={isMobile ? 'h6' : 'h5'} fontWeight="bold" color="primary" sx={{ textAlign: isMobile ? 'center' : 'left' }}>
            Управление результатами анализов
          </Typography>
          <Button 
            variant="contained" 
            startIcon={<AddIcon />} 
            onClick={handleAddResult}
            size={isMobile ? 'small' : 'medium'}
            sx={{ width: isMobile ? '100%' : 'auto' }}
          >
            Добавить результат
          </Button>
        </Stack>
      </Box>

      {/* Фильтры */}
      <Paper sx={{ mb: isMobile ? 2 : 3, p: isMobile ? 1.2 : 2 }}>
        <Box display="flex" gap={isMobile ? 1 : 2} flexDirection={isMobile ? 'column' : 'row'} flexWrap={isMobile ? 'nowrap' : 'wrap'} alignItems={isMobile ? 'stretch' : 'center'}>
          <TextField
            label="Поиск (ФИО пациента, ID анализа)"
            value={search}
            onChange={e => setSearch(e.target.value)}
            size={isMobile ? 'small' : 'medium'}
            InputLabelProps={{ shrink: true }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              )
            }}
            sx={{ minWidth: isMobile ? 0 : 260 }}
          />
          <TextField
            label="Дата с"
            type="date"
            value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
            size={isMobile ? 'small' : 'medium'}
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            label="Дата по"
            type="date"
            value={dateTo}
            onChange={e => setDateTo(e.target.value)}
            size={isMobile ? 'small' : 'medium'}
            InputLabelProps={{ shrink: true }}
          />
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
          <FormControl size={isMobile ? 'small' : 'medium'} sx={{ minWidth: isMobile ? 100 : 160 }}>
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
          <Button 
            variant="contained" 
            onClick={fetchResults} 
            sx={{ ml: isMobile ? 0 : 'auto', width: isMobile ? '100%' : 'auto', mt: isMobile ? 1 : 0 }}
            size={isMobile ? 'small' : 'medium'}
          >
            Применить
          </Button>
        </Box>
      </Paper>

      {/* Таблица/карточки результатов */}
      <Paper sx={{ position: 'relative', p: isMobile ? 1 : 0 }}>
        {isMobile ? (
          <Box>
            {results.length === 0 ? (
              <Box textAlign="center" py={2}>
                {loading ? (
                  <CircularProgress size={24} />
                ) : (
                  'Нет доступных результатов анализов'
                )}
              </Box>
            ) : results.map(result => (
              <Paper key={result.result_id} sx={{ mb: 1, p: 1.2, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Typography variant="subtitle2" fontWeight={600}>
                  {result.patient?.last_name} {result.patient?.first_name}
                </Typography>
                <Typography variant="body2">Дата: {new Date(result.created_at).toLocaleString('ru-RU')}</Typography>
                <Typography variant="body2">Тип анализа: {result.analysis_type?.name || '-'}</Typography>
                <Box display="flex" alignItems="center" gap={1} mt={0.5}>
                  {result.status === 'pending' && <Chip label="Ожидает" color="warning" size="small" />}
                  {result.status === 'in_progress' && <Chip label="В процессе" color="info" size="small" />}
                  {result.status === 'ready' && <Chip label="Готов" color="success" size="small" />}
                  {result.status === 'delivered' && <Chip label="Доставлен" color="default" size="small" />}
                  {!['pending', 'in_progress', 'ready', 'delivered'].includes(result.status) && result.status}
                </Box>
                <Box display="flex" flexWrap="wrap" gap={1} mt={1}>
                  <Tooltip title="Просмотреть">
                    <IconButton 
                      size="small" 
                      color="primary"
                      onClick={() => handleViewResult(result)}
                    >
                      <VisibilityIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Редактировать">
                    <IconButton 
                      size="small" 
                      color="primary"
                      onClick={() => handleEditResult(result)}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  {result.files && result.files.length > 0 && (
                    <Tooltip title="Скачать файл">
                      <IconButton 
                        size="small" 
                        color="primary"
                        onClick={() => handleDownloadFile(result.files[0].url || result.files[0].file)}
                      >
                        <FileDownloadIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {result.status === 'ready' && (
                    <Tooltip title="Отправить пациенту">
                      <IconButton 
                        size="small" 
                        color="success"
                        onClick={() => handleSendToPatient(result)}
                      >
                        <SendIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {result.status === 'ready' && result.doctor && (
                    <>
                      <Tooltip title="Отправить врачу">
                        <IconButton 
                          size="small" 
                          color="primary"
                          onClick={() => handleSendToDoctor(result)}
                        >
                          <SendIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Отправить обоим">
                        <IconButton 
                          size="small" 
                          color="secondary"
                          onClick={() => handleSendToBoth(result)}
                        >
                          <PeopleAltIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </>
                  )}
                  <Tooltip title="Скачать PDF">
                    <IconButton 
                      size="small" 
                      color="primary"
                      onClick={() => handleExportSinglePdf(result)}
                    >
                      <FileDownloadIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Paper>
            ))}
          </Box>
        ) : (
          <TableContainer>
            <Table>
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
                    <TableCell colSpan={5} align="center" sx={{ py: 3 }}>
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
                      '&:hover': {
                        backgroundColor: theme.palette.action.hover
                      }
                    }}
                  >
                    <TableCell>{result.patient?.last_name} {result.patient?.first_name}</TableCell>
                    <TableCell>{new Date(result.created_at).toLocaleString('ru-RU')}</TableCell>
                    <TableCell>{result.analysis_type?.name || '-'}</TableCell>
                    <TableCell>
                      {result.status === 'pending' && <Chip label="Ожидает" color="warning" size="small" />}
                      {result.status === 'in_progress' && <Chip label="В процессе" color="info" size="small" />}
                      {result.status === 'ready' && <Chip label="Готов" color="success" size="small" />}
                      {result.status === 'delivered' && <Chip label="Доставлен" color="default" size="small" />}
                      {!['pending', 'in_progress', 'ready', 'delivered'].includes(result.status) && result.status}
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1}>
                        <Tooltip title="Просмотреть">
                          <IconButton 
                            size="small" 
                            color="primary"
                            onClick={() => handleViewResult(result)}
                          >
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Редактировать">
                          <IconButton 
                            size="small" 
                            color="primary"
                            onClick={() => handleEditResult(result)}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {result.files && result.files.length > 0 && (
                          <Tooltip title="Скачать файл">
                            <IconButton 
                              size="small" 
                              color="primary"
                              onClick={() => handleDownloadFile(result.files[0].url || result.files[0].file)}
                            >
                              <FileDownloadIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {result.status === 'ready' && (
                          <Tooltip title="Отправить пациенту">
                            <IconButton 
                              size="small" 
                              color="success"
                              onClick={() => handleSendToPatient(result)}
                            >
                              <SendIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {result.status === 'ready' && result.doctor && (
                          <>
                            <Tooltip title="Отправить врачу">
                              <IconButton 
                                size="small" 
                                color="primary"
                                onClick={() => handleSendToDoctor(result)}
                              >
                                <SendIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Отправить обоим">
                              <IconButton 
                                size="small" 
                                color="secondary"
                                onClick={() => handleSendToBoth(result)}
                              >
                                <PeopleAltIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                        <Tooltip title="Скачать PDF">
                          <IconButton 
                            size="small" 
                            color="primary"
                            onClick={() => handleExportSinglePdf(result)}
                          >
                            <FileDownloadIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Диалог просмотра результата */}
      <Dialog 
        open={viewDialogOpen} 
        onClose={() => setViewDialogOpen(false)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h6">
              {selectedResult?.analysis_type?.name || 'Результат анализа'}
            </Typography>
            <IconButton onClick={() => setViewDialogOpen(false)} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          {selectedResult && (
            <LabStaffResultViewer 
              result={selectedResult} 
              onDownloadFile={handleDownloadFile}
              onSendToPatient={handleSendToPatient}
              onSendToDoctor={handleSendToDoctor}
              onSendToBoth={handleSendToBoth}
              onPrint={handlePrintResult}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Диалог редактирования результата */}
      <Dialog 
        open={editDialogOpen} 
        onClose={() => setEditDialogOpen(false)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h6">
              Редактирование результата анализа
            </Typography>
            <IconButton onClick={() => setEditDialogOpen(false)} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          {selectedResult && (
            <LabStaffResultEditor 
              result={selectedResult}
              onSave={handleResultSaved}
              onCancel={() => setEditDialogOpen(false)}
              testTypes={types}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Диалог добавления нового результата */}
      <Dialog 
        open={addDialogOpen} 
        onClose={() => setAddDialogOpen(false)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h6">
              Добавление нового результата анализа
            </Typography>
            <IconButton onClick={() => setAddDialogOpen(false)} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          <LabStaffResultEditor 
            isNew={true}
            onSave={handleResultSaved}
            onCancel={() => setAddDialogOpen(false)}
            testTypes={types}
          />
        </DialogContent>
      </Dialog>

      {/* Snackbar для уведомлений */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={closeSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={closeSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default LabStaffResults; 