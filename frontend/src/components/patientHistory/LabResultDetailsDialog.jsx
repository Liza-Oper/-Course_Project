import React from 'react';
import { 
  Dialog, DialogTitle, DialogContent, DialogActions, Box, Typography, Grid, IconButton,
  Divider, Paper, List, ListItem, ListItemText, Button,
  Chip 
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { useTheme } from '@mui/material/styles';
import labResultsService from '../../services/labResultsService';
import { useApp } from '../../context/AppContext';

/**
 * Компонент для отображения подробной информации о результате анализа
 */
const LabResultDetailsDialog = ({ open, onClose, labResult }) => {
  const theme = useTheme();
  const { addNotification } = useApp();
  
  if (!labResult) return null;

  // Форматирование даты
  const formatDate = (dateString) => {
    try {
      return format(new Date(dateString), 'dd.MM.yyyy HH:mm', { locale: ru });
    } catch (e) {
      return dateString || '—';
    }
  };

  // Определение цвета статуса
  const getStatusChip = (status) => {
    if (status === 'pending') return <Chip label="Ожидает" color="warning" size="small" />;
    if (status === 'in_progress') return <Chip label="В процессе" color="info" size="small" />;
    if (status === 'ready') return <Chip label="Выполнен" color="success" size="small" />;
    if (status === 'delivered') return <Chip label="Доставлен" color="default" size="small" />;
    return <Typography>{status || '—'}</Typography>;
  };
  
  // Скачивание файла результата анализа
  const handleDownloadLabFile = async (fileUrl) => {
    try {
      const blob = await labResultsService.downloadResultFile(fileUrl);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `result_${labResult.result_id}.pdf`; // или другое подходящее имя файла
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Ошибка при скачивании файла:', err);
      addNotification('Не удалось скачать файл', 'error');
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">Результат анализа</Typography>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          {/* Основная информация */}
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle2">Тип анализа:</Typography>
            <Typography variant="body1" gutterBottom>{labResult.analysis_type?.name || '—'}</Typography>
            
            <Typography variant="subtitle2" sx={{ mt: 2 }}>Дата и время:</Typography>
            <Typography variant="body1" gutterBottom>{formatDate(labResult.created_at)}</Typography>
            
            <Typography variant="subtitle2" sx={{ mt: 2 }}>Статус:</Typography>
            <Box sx={{ mb: 2 }}>{getStatusChip(labResult.status)}</Box>
            
            <Typography variant="subtitle2" sx={{ mt: 2 }}>Комментарий:</Typography>
            <Typography variant="body1" gutterBottom>{labResult.comment || '-'}</Typography>
          </Grid>

          {/* Результаты */}
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle2">Показатели:</Typography>
            <Box sx={{ bgcolor: theme.palette.action.hover, p: 2, borderRadius: 2, mb: 2 }}>
              {labResult.results_data && Object.keys(labResult.results_data).length > 0 ? (
                <List dense>
                  {Object.entries(labResult.results_data).map(([key, value]) => (
                    <ListItem key={key}>
                      {typeof value === 'object' && value !== null && value.name ? (
                        <ListItemText 
                          primary={value.name}
                          secondary={
                            <>
                              <span><b>Уровень у пациента:</b> {value.value} {value.unit}</span><br />
                              {value.reference_range && (
                                <span style={{ color: '#90caf9' }}>
                                  <b>Норма:</b> {typeof value.reference_range === 'object' && value.reference_range !== null
                                    ? `${value.reference_range.min ?? ''} - ${value.reference_range.max ?? ''} ${value.unit || ''}`
                                    : `${value.reference_range} ${value.unit || ''}`
                                  }
                                </span>
                              )}
                            </>
                          }
                        />
                      ) : (
                        <ListItemText 
                          primary={key}
                          secondary={typeof value === 'object' ? JSON.stringify(value) : String(value || '—')}
                        />
                      )}
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography color="text.secondary">Данные отсутствуют</Typography>
              )}
            </Box>
            
            {labResult.file_url && (
              <Button
                onClick={() => handleDownloadLabFile(labResult.file_url)}
                startIcon={<DownloadIcon />}
                variant="outlined"
                sx={{ mt: 1 }}
              >
                Скачать файл
              </Button>
            )}
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Закрыть</Button>
      </DialogActions>
    </Dialog>
  );
};

export default LabResultDetailsDialog; 