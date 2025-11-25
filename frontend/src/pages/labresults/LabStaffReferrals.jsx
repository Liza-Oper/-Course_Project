import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Button, TextField, InputAdornment, IconButton, FormControl, InputLabel, Select, MenuItem,
  Dialog, DialogTitle, DialogContent, DialogActions, CircularProgress, Stack, Chip, Alert,
  Snackbar, Divider, Tooltip, TablePagination,
  useMediaQuery
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import FilterListIcon from '@mui/icons-material/FilterList';
import CloseIcon from '@mui/icons-material/Close';
import AssignmentIcon from '@mui/icons-material/Assignment';
import { useNavigate } from 'react-router-dom';
import { labResultsService } from '../../services';
import { useApp } from '../../context/AppContext';

const LabStaffReferrals = () => {
  const navigate = useNavigate();
  const { addNotification } = useApp();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  // Состояния для данных
  const [referrals, setReferrals] = useState([]);
  const [testTypes, setTestTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReferral, setSelectedReferral] = useState(null);
  
  // Состояния для фильтров
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  
  // Состояния для диалогов
  const [createResultDialog, setCreateResultDialog] = useState(false);
  const [filterDialog, setFilterDialog] = useState(false);
  
  // Состояние для снэкбара
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });
  
  // Состояния для создания результата
  const [resultData, setResultData] = useState({
    comment: '',
    status: 'pending',
    results_data: {}
  });
  
  // Состояния для пагинации
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  
  // Загрузка типов анализов
  useEffect(() => {
    const fetchTestTypes = async () => {
      try {
        const types = await labResultsService.getLabTestTypes();
        setTestTypes(Array.isArray(types) ? types : (types.results || []));
      } catch (error) {
        console.error('Ошибка при загрузке типов анализов:', error);
        addNotification('Не удалось загрузить типы анализов', 'error');
      }
    };
    
    fetchTestTypes();
  }, [addNotification]);
  
  // Загрузка направлений на анализы
  const fetchReferrals = async () => {
    try {
      setLoading(true);
      const params = {
        search: searchQuery,
        test_type: selectedType,
        start_date: dateRange.start,
        end_date: dateRange.end
      };
      
      const data = await labResultsService.getTestReferrals(params);
      setReferrals(data);
    } catch (error) {
      console.error('Ошибка при загрузке направлений на анализы:', error);
      addNotification('Не удалось загрузить направления на анализы', 'error');
    } finally {
      setLoading(false);
    }
  };
  
  // Загрузка направлений при первом рендере и при изменении фильтров
  useEffect(() => {
    fetchReferrals();
  }, [searchQuery, selectedType, dateRange]);
  
  // Обработчики для диалогов
  const handleOpenCreateResultDialog = (referral) => {
    setSelectedReferral(referral);
    setResultData({ comment: '', status: 'pending', results_data: {} });
    setCreateResultDialog(true);
  };
  
  const handleCloseCreateResultDialog = () => {
    setCreateResultDialog(false);
    setSelectedReferral(null);
  };
  
  const handleOpenFilterDialog = () => {
    setFilterDialog(true);
  };
  
  const handleCloseFilterDialog = () => {
    setFilterDialog(false);
  };
  
  // Обработчик для создания результата анализа на основе направления
  const handleCreateResult = async () => {
    if (!selectedReferral) return;
    
    try {
      setLoading(true);
      
      const response = await labResultsService.createLabResultFromReferral(
        selectedReferral.referral_id,
        resultData
      );
      
      setSnackbar({
        open: true,
        message: 'Результат анализа успешно создан',
        severity: 'success'
      });
      
      // Закрываем диалог создания результата
      handleCloseCreateResultDialog();
      
      // Обновляем список направлений
      fetchReferrals();
      
      // Перенаправляем на страницу редактирования результата
      if (response && response.result_id) {
        navigate(`/lab-results?edit=${response.result_id}`);
      }
    } catch (error) {
      console.error('Ошибка при создании результата анализа:', error);
      setSnackbar({
        open: true,
        message: 'Ошибка при создании результата анализа',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Обработчики для снэкбара
  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };
  
  // Обработчики для пагинации
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };
  
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };
  
  // Применение фильтров
  const handleApplyFilters = () => {
    setPage(0);
    fetchReferrals();
    handleCloseFilterDialog();
  };
  
  // Сброс фильтров
  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedType('');
    setDateRange({ start: '', end: '' });
    setPage(0);
    handleCloseFilterDialog();
  };
  
  return (
    <Box sx={{ px: isMobile ? 0.5 : 0 }}>
      <Box sx={{ mb: isMobile ? 2 : 3, display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', gap: isMobile ? 1 : 0 }}>
        <Typography variant={isMobile ? 'h6' : 'h5'} sx={{ textAlign: isMobile ? 'center' : 'left', mb: isMobile ? 1 : 0 }}>Направления на анализы</Typography>
        <Box sx={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: 1 }}>
          <TextField
            placeholder="Поиск пациента или анализа"
            variant="outlined"
            size={isMobile ? 'small' : 'medium'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              )
            }}
            sx={{ mb: isMobile ? 1 : 0 }}
          />
          <Button
            variant="outlined"
            startIcon={<FilterListIcon />}
            onClick={handleOpenFilterDialog}
            size={isMobile ? 'small' : 'medium'}
            sx={{ width: isMobile ? '100%' : 'auto' }}
          >
            Фильтры
          </Button>
        </Box>
      </Box>
      <Paper sx={{ width: '100%', overflow: 'hidden', p: isMobile ? 1 : 0 }}>
        {isMobile ? (
          <Box>
            {loading ? (
              <Box display="flex" justifyContent="center" alignItems="center" py={2}>
                <CircularProgress size={24} />
              </Box>
            ) : referrals.length === 0 ? (
              <Box textAlign="center" py={2}>
                <Typography>Нет направлений на анализы</Typography>
              </Box>
            ) : (
              referrals
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((referral) => (
                  <Paper key={referral.referral_id} sx={{ mb: 1, p: 1.2, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    <Typography variant="subtitle2" fontWeight={600}>
                      {referral.patient?.last_name} {referral.patient?.first_name}
                    </Typography>
                    <Typography variant="body2">Тип анализа: {referral.test_type_name}</Typography>
                    <Typography variant="body2">Врач: {referral.doctor ? `${referral.doctor.last_name} ${referral.doctor.first_name}` : 'Не указан'}</Typography>
                    <Typography variant="body2">Дата: {new Date(referral.created_at).toLocaleDateString('ru-RU')}</Typography>
                    <Tooltip title={referral.comment || ''}>
                      <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 200, cursor: 'pointer' }}>
                        {referral.comment || 'Нет комментария'}
                      </Typography>
                    </Tooltip>
                    <Button
                      variant="outlined"
                      size="small"
                      fullWidth
                      startIcon={<AssignmentIcon fontSize="small" />}
                      sx={{ mt: 1 }}
                      onClick={() => handleOpenCreateResultDialog(referral)}
                    >
                      Создать результат
                    </Button>
                  </Paper>
                ))
            )}
            {/* Пагинация для мобильных */}
            <Box display="flex" justifyContent="center" alignItems="center" mt={2}>
              <Button
                size="small"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
                sx={{ mr: 1 }}
              >
                Назад
              </Button>
              <Typography variant="body2">{page + 1} / {Math.ceil(referrals.length / rowsPerPage) || 1}</Typography>
              <Button
                size="small"
                disabled={page >= Math.ceil(referrals.length / rowsPerPage) - 1}
                onClick={() => setPage(page + 1)}
                sx={{ ml: 1 }}
              >
                Вперёд
              </Button>
            </Box>
          </Box>
        ) : (
          <>
            <TableContainer sx={{ maxHeight: 'calc(100vh - 250px)' }}>
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Дата</TableCell>
                    <TableCell>Пациент</TableCell>
                    <TableCell>Тип анализа</TableCell>
                    <TableCell>Врач</TableCell>
                    <TableCell>Комментарий</TableCell>
                    <TableCell align="center">Действия</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        <CircularProgress size={32} />
                      </TableCell>
                    </TableRow>
                  ) : referrals.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        <Typography>Нет направлений на анализы</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    referrals
                      .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                      .map((referral) => (
                        <TableRow key={referral.referral_id}>
                          <TableCell>
                            {new Date(referral.created_at).toLocaleDateString('ru-RU')}
                          </TableCell>
                          <TableCell>
                            {referral.patient?.last_name} {referral.patient?.first_name}
                          </TableCell>
                          <TableCell>{referral.test_type_name}</TableCell>
                          <TableCell>
                            {referral.doctor ? `${referral.doctor.last_name} ${referral.doctor.first_name}` : 'Не указан'}
                          </TableCell>
                          <TableCell>
                            <Tooltip title={referral.comment || ''}>
                              <Typography
                                variant="body2"
                                noWrap
                                sx={{ maxWidth: 200, cursor: 'pointer' }}
                              >
                                {referral.comment || 'Нет комментария'}
                              </Typography>
                            </Tooltip>
                          </TableCell>
                          <TableCell align="center">
                            <Button
                              variant="outlined"
                              size="small"
                              startIcon={<AssignmentIcon />}
                              onClick={() => handleOpenCreateResultDialog(referral)}
                            >
                              Создать результат
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              rowsPerPageOptions={[5, 10, 25]}
              component="div"
              count={referrals.length}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
              labelRowsPerPage="Строк на странице:"
              labelDisplayedRows={({ from, to, count }) => `${from}-${to} из ${count}`}
            />
          </>
        )}
      </Paper>
      {/* Диалоги и снэкбар без изменений, только уменьшение отступов для мобильных */}
      <Dialog open={filterDialog} onClose={handleCloseFilterDialog} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontSize: isMobile ? '1rem' : '1.25rem', pb: isMobile ? 1 : 2 }}>
          Фильтры
          <IconButton
            aria-label="close"
            onClick={handleCloseFilterDialog}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: isMobile ? 1 : 2 }}>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <FormControl fullWidth size={isMobile ? 'small' : 'medium'}>
              <InputLabel>Тип анализа</InputLabel>
              <Select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                label="Тип анализа"
              >
                <MenuItem value="">Все типы</MenuItem>
                {testTypes.map((type) => (
                  <MenuItem key={type.id} value={type.id}>
                    {type.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Divider>Период</Divider>
            <Stack direction="row" spacing={2}>
              <TextField
                label="С"
                type="date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                size={isMobile ? 'small' : 'medium'}
              />
              <TextField
                label="По"
                type="date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={dateRange.end}
                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                size={isMobile ? 'small' : 'medium'}
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: isMobile ? 1 : 2 }}>
          <Button onClick={handleResetFilters}>Сбросить</Button>
          <Button onClick={handleApplyFilters} variant="contained">
            Применить
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={createResultDialog} onClose={handleCloseCreateResultDialog} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontSize: isMobile ? '1rem' : '1.25rem', pb: isMobile ? 1 : 2 }}>
          Создание результата анализа
          <IconButton
            aria-label="close"
            onClick={handleCloseCreateResultDialog}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: isMobile ? 1 : 2 }}>
          {selectedReferral && (
            <Stack spacing={3} sx={{ mt: 1 }}>
              <Box>
                <Typography variant={isMobile ? 'subtitle2' : 'subtitle1'} fontWeight="bold">
                  Информация о направлении
                </Typography>
                <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Пациент:
                    </Typography>
                    <Typography variant="body2">
                      {selectedReferral.patient?.last_name} {selectedReferral.patient?.first_name}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Тип анализа:
                    </Typography>
                    <Typography variant="body2">{selectedReferral.test_type_name}</Typography>
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Врач:
                    </Typography>
                    <Typography variant="body2">
                      {selectedReferral.doctor ? `${selectedReferral.doctor.last_name} ${selectedReferral.doctor.first_name}` : 'Не указан'}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Дата направления:
                    </Typography>
                    <Typography variant="body2">
                      {new Date(selectedReferral.created_at).toLocaleDateString('ru-RU')}
                    </Typography>
                  </Box>
                </Box>
                {selectedReferral.comment && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant={isMobile ? 'body2' : 'subtitle2'}>Комментарий врача:</Typography>
                    <Typography variant="body2" sx={{ mt: 0.5, p: 1, bgcolor: 'background.default', borderRadius: 1 }}>
                      {selectedReferral.comment}
                    </Typography>
                  </Box>
                )}
              </Box>
              <Divider />
              <Box>
                <Typography variant={isMobile ? 'subtitle2' : 'subtitle1'} fontWeight="bold">
                  Данные результата
                </Typography>
                <Alert severity="info" sx={{ my: 1 }}>
                  После создания результата вы сможете заполнить все показатели и загрузить файлы в редакторе.
                </Alert>
                <TextField
                  label="Комментарий лаборанта"
                  multiline
                  rows={3}
                  fullWidth
                  margin="normal"
                  value={resultData.comment}
                  onChange={(e) => setResultData({ ...resultData, comment: e.target.value })}
                  size={isMobile ? 'small' : 'medium'}
                />
              </Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ p: isMobile ? 1 : 2 }}>
          <Button onClick={handleCloseCreateResultDialog}>Отмена</Button>
          <Button 
            onClick={handleCreateResult} 
            variant="contained" 
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : <AddIcon />}
          >
            Создать и перейти к редактированию
          </Button>
        </DialogActions>
      </Dialog>
      {/* Снэкбар без изменений */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default LabStaffReferrals; 