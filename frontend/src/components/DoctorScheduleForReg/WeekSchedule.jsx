import React from 'react';
import { Box, Typography, Button, Grid, Card, CardHeader, CardContent, Chip, Paper, IconButton, Tooltip, useTheme } from '@mui/material';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import RefreshIcon from '@mui/icons-material/Refresh';

const getStatusColor = (status, theme) => {
  switch (status) {
    case 'Есть записи': return theme.palette.success.main; // зеленый
    case 'Нет записей': return theme.palette.primary.main; // синий
    case 'Выходной день': return theme.palette.error.main; // красный
    default: return theme.palette.grey[500]; // серый
  }
};

const getStatusTextColor = (status) => {
  switch (status) {
    case 'Есть записи': return 'primary';
    case 'Нет записей': return 'success';
    case 'Выходной день': return 'error';
    default: return 'default';
  }
};

const formatDate = (date) => date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
const formatDayOfWeek = (date) => date.toLocaleDateString('ru-RU', { weekday: 'short' });

const formatWeekPeriod = (currentWeekStart) => {
  const endOfWeek = new Date(currentWeekStart);
  endOfWeek.setDate(currentWeekStart.getDate() + 6);
  const startDay = currentWeekStart.getDate();
  const startMonth = currentWeekStart.toLocaleDateString('ru-RU', { month: 'long' });
  const endDay = endOfWeek.getDate();
  const endMonth = endOfWeek.toLocaleDateString('ru-RU', { month: 'long' });
  if (startMonth === endMonth) {
    return `${startDay} - ${endDay} ${startMonth}`;
  } else {
    return `${startDay} ${startMonth} - ${endDay} ${endMonth}`;
  }
};

const WeekSchedule = ({ weekSchedule, currentWeekStart, setCurrentWeekStart, setSelectedDate, setViewMode, onRefresh }) => {
  const theme = useTheme();
  
  const handleWeekChange = (direction) => {
    const newWeek = new Date(currentWeekStart);
    newWeek.setDate(currentWeekStart.getDate() + (direction === 'next' ? 7 : -7));
    setCurrentWeekStart(newWeek);
    setSelectedDate(null);
    setViewMode('week');
  };
  const handleDaySelect = (date) => {
    setSelectedDate(date);
    setViewMode('day');
  };

  const endDate = new Date(currentWeekStart);
  endDate.setDate(currentWeekStart.getDate() + 6);
  
  const weekDateRange = formatWeekPeriod(currentWeekStart);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" component="h2">
          Расписание на неделю: {weekDateRange}
        </Typography>
        <Box>
          <Tooltip title="Обновить данные с сервера">
            <Button 
              variant="outlined" 
              color="primary" 
              startIcon={<RefreshIcon />}
              onClick={onRefresh}
              size="small"
              sx={{ mr: 2 }}
            >
              Обновить
            </Button>
          </Tooltip>
          <IconButton onClick={() => handleWeekChange('prev')}>
            <ArrowBackIosNewIcon fontSize="small" />
          </IconButton>
          <IconButton onClick={() => handleWeekChange('next')}>
            <ArrowForwardIosIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>
      
      <Grid container spacing={2}>
        {weekSchedule.map((day, index) => {
          const isToday = day.date.toDateString() === new Date().toDateString();
          const statusColor = getStatusColor(day.status, theme);
          const statusTextColor = getStatusTextColor(day.status);
          return (
            <Grid item xs={12} sm={6} md={3} lg={12/7} key={index}>
              <Paper
                elevation={2}
                sx={{
                  p: 2,
                  cursor: day.status !== 'Выходной день' ? 'pointer' : 'not-allowed',
                  borderLeft: `5px solid ${statusColor}`,
                  bgcolor: day.status === 'Выходной день' 
                    ? theme.palette.mode === 'dark' 
                      ? theme.palette.grey[800] 
                      : theme.palette.grey[100]
                    : theme.palette.background.paper,
                  '&:hover': {
                    bgcolor: day.status !== 'Выходной день' 
                      ? theme.palette.mode === 'dark'
                        ? theme.palette.primary.dark
                        : theme.palette.primary.light
                      : theme.palette.mode === 'dark'
                        ? theme.palette.grey[800]
                        : theme.palette.grey[100],
                    boxShadow: day.status !== 'Выходной день' ? 3 : 2
                  }
                }}
                onClick={() => day.status !== 'Выходной день' && handleDaySelect(day.date)}
              >
                <Typography variant="subtitle1" sx={{ fontWeight: isToday ? 'bold' : 'normal' }}>
                  {formatDayOfWeek(day.date)}, {formatDate(day.date)}
                </Typography>
                <Typography variant="body2" color={statusTextColor}>
                  {day.status}
                </Typography>
              </Paper>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
};

export default WeekSchedule; 