import React, { useState } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Button, Tab, Tabs, Grid, Divider, CircularProgress, IconButton, Tooltip, Stack,
  useMediaQuery
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import PrintIcon from '@mui/icons-material/Print';
import SendIcon from '@mui/icons-material/Send';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';

const LabStaffResultViewer = ({ result, onDownloadFile, onSendToPatient, onSendToDoctor, onSendToBoth, onPrint }) => {
  const [tabValue, setTabValue] = useState(0);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  if (!result) {
    return (
      <Box display="flex" justifyContent="center" p={4}>
        <CircularProgress />
      </Box>
    );
  }

  const getStatusText = (status) => {
    switch (status) {
      case 'pending':
        return 'Ожидает';
      case 'in_progress':
        return 'В процессе';
      case 'ready':
        return 'Выполнен';
      case 'delivered':
        return 'Доставлен';
      default:
        return status || 'Неизвестно';
    }
  };

  return (
    <Box>
      {/* Панель с кнопками действий */}
      <Stack direction={isMobile ? 'column' : 'row'} spacing={2} sx={{ mb: 3 }}>
        {result.status === 'ready' && (
          <>
            <Button 
              variant="contained" 
              color="primary" 
              startIcon={<SendIcon />}
              onClick={() => onSendToPatient(result)}
              size={isMobile ? 'small' : 'medium'}
              sx={{ width: isMobile ? '100%' : 'auto' }}
            >
              Отправить пациенту
            </Button>
            {result.doctor && (
              <>
                <Button 
                  variant="outlined" 
                  color="primary" 
                  startIcon={<SendIcon />}
                  onClick={() => onSendToDoctor(result)}
                  size={isMobile ? 'small' : 'medium'}
                  sx={{ width: isMobile ? '100%' : 'auto' }}
                >
                  Отправить врачу
                </Button>
                <Button 
                  variant="contained" 
                  color="secondary" 
                  startIcon={<PeopleAltIcon />}
                  onClick={() => onSendToBoth(result)}
                  size={isMobile ? 'small' : 'medium'}
                  sx={{ width: isMobile ? '100%' : 'auto' }}
                >
                  Отправить обоим
                </Button>
              </>
            )}
          </>
        )}
      </Stack>

      <Tabs value={tabValue} onChange={handleTabChange} sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}
        variant={isMobile ? 'scrollable' : 'standard'}
        scrollButtons={isMobile ? 'auto' : false}
      >
        <Tab label="Результаты" />
        <Tab label="Информация о пациенте" />
        {result.files && result.files.length > 0 && <Tab label="Файлы" />}
      </Tabs>

      {tabValue === 0 && (
        <Box sx={{ p: isMobile ? 1 : 2 }}>
          <Typography variant={isMobile ? 'subtitle2' : 'subtitle1'} fontWeight="bold" gutterBottom>
            Результаты анализа
          </Typography>
          {result.results_data && Object.keys(result.results_data).length > 0 ? (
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
                  {Object.entries(result.results_data).map(([key, value]) => (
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
              Нет детальных результатов
            </Typography>
          )}

          {result.comment && (
            <Box mt={3}>
              <Typography variant={isMobile ? 'subtitle2' : 'subtitle1'} fontWeight="bold" gutterBottom>
                Комментарий лаборанта
              </Typography>
              <Paper variant="outlined" sx={{ p: isMobile ? 1 : 2 }}>
                <Typography>{result.comment}</Typography>
              </Paper>
            </Box>
          )}
        </Box>
      )}

      {tabValue === 1 && (
        <Box sx={{ p: isMobile ? 1 : 2 }}>
          <Grid container spacing={isMobile ? 1 : 2}>
            <Grid item xs={12} md={6}>
              <Typography variant={isMobile ? 'subtitle2' : 'subtitle1'} fontWeight="bold" gutterBottom>
                Информация о пациенте
              </Typography>
              <Paper variant="outlined" sx={{ p: isMobile ? 1 : 2 }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">ФИО:</Typography>
                    <Typography variant="body2" fontWeight="medium">
                      {result.patient?.last_name} {result.patient?.first_name} {result.patient?.middle_name}
                    </Typography>
                  </Box>
                  <Divider />
                  {result.patient?.birth_date && (
                    <>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">Дата рождения:</Typography>
                        <Typography variant="body2" fontWeight="medium">
                          {new Date(result.patient.birth_date).toLocaleDateString('ru-RU')}
                        </Typography>
                      </Box>
                      <Divider />
                    </>
                  )}
                  {result.patient?.email && (
                    <>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">Email:</Typography>
                        <Typography variant="body2" fontWeight="medium">
                          {result.patient.email}
                        </Typography>
                      </Box>
                      <Divider />
                    </>
                  )}
                  {result.patient?.phone && (
                    <>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">Телефон:</Typography>
                        <Typography variant="body2" fontWeight="medium">
                          {result.patient.phone}
                        </Typography>
                      </Box>
                    </>
                  )}
                </Box>
              </Paper>
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography variant={isMobile ? 'subtitle2' : 'subtitle1'} fontWeight="bold" gutterBottom>
                Информация об анализе
              </Typography>
              <Paper variant="outlined" sx={{ p: isMobile ? 1 : 2 }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">Тип анализа:</Typography>
                    <Typography variant="body2" fontWeight="medium">
                      {result.analysis_type?.name || 'Не указан'}
                    </Typography>
                  </Box>
                  <Divider />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">Дата создания:</Typography>
                    <Typography variant="body2" fontWeight="medium">
                      {new Date(result.created_at).toLocaleString('ru-RU')}
                    </Typography>
                  </Box>
                  <Divider />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">Последнее обновление:</Typography>
                    <Typography variant="body2" fontWeight="medium">
                      {new Date(result.updated_at).toLocaleString('ru-RU')}
                    </Typography>
                  </Box>
                  <Divider />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">Статус:</Typography>
                    <Typography variant="body2" fontWeight="medium">
                      {getStatusText(result.status)}
                    </Typography>
                  </Box>
                  {result.doctor && (
                    <>
                      <Divider />
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">Направивший врач:</Typography>
                        <Typography variant="body2" fontWeight="medium">
                          {`${result.doctor.last_name} ${result.doctor.first_name}`}
                        </Typography>
                      </Box>
                    </>
                  )}
                  {result.staff && (
                    <>
                      <Divider />
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">Лаборант:</Typography>
                        <Typography variant="body2" fontWeight="medium">
                          {`${result.staff.last_name} ${result.staff.first_name}`}
                        </Typography>
                      </Box>
                    </>
                  )}
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Box>
      )}

      {tabValue === 2 && result.files && (
        <Box sx={{ p: isMobile ? 1 : 2 }}>
          <Typography variant={isMobile ? 'subtitle2' : 'subtitle1'} fontWeight="bold" gutterBottom>
            Прикрепленные файлы
          </Typography>
          <Box display="flex" flexDirection="column" gap={2}>
            {result.files.length === 0 ? (
              <Typography color="text.secondary">
                Нет прикрепленных файлов
              </Typography>
            ) : (
              result.files.map((file, index) => (
                <Paper key={index} variant="outlined" sx={{ p: isMobile ? 1 : 2 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Typography>
                      {file.name || `Файл #${index + 1}`}
                    </Typography>
                    <Tooltip title="Скачать файл">
                      <IconButton
                        size="small"
                        onClick={() => onDownloadFile(file.url || file.file)}
                        color="primary"
                      >
                        <FileDownloadIcon />
                      </IconButton>
                    </Tooltip>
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

export default LabStaffResultViewer; 